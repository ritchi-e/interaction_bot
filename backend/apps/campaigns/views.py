import hmac

from django.conf import settings
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.agents.model_overrides import voice_preset_for
from apps.calls.serializers import CallRequestSerializer
from apps.calls.models import CallRequest, ContextViolation, Lead
from apps.calls.services import apply_decision
from apps.compliance.models import CallPermission
from apps.campaigns.models import Campaign, OutboundTemplateMessage
from apps.campaigns.prompt_compiler import (
    MINIMAL_DOGRAH_PROMPT,
    brand_business_name,
    compile_system_prompt,
    facts_block,
)
from apps.campaigns.serializers import CampaignSerializer
from apps.compliance.phones import normalise_indian_mobile


def require_internal(request):
    expected = settings.INTERNAL_API_TOKEN
    given = request.headers.get("X-Internal-Token", "")
    if not expected or not hmac.compare_digest(given, expected):
        raise PermissionDenied("Invalid internal token")


class CampaignViewSet(viewsets.ModelViewSet):
    serializer_class = CampaignSerializer

    def get_queryset(self):
        organisation = self.request.user.organisation
        if organisation is None:
            return Campaign.objects.none()
        return Campaign.objects.filter(organisation=organisation).select_related("context").prefetch_related("keywords")

    def perform_create(self, serializer):
        serializer.save()

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["organisation"] = self.request.user.organisation
        return context

    @action(detail=True, methods=["post"], url_path="preview-prompt")
    def preview_prompt(self, request, pk=None):
        campaign = self.get_object()
        if not hasattr(campaign, "context"):
            return Response({"detail": "Campaign has no context yet."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {
                "system_prompt": compile_system_prompt(campaign),
                "dograh_node_prompt": MINIMAL_DOGRAH_PROMPT,
                "note": (
                    "Paste dograh_node_prompt into the Dograh agent node. "
                    "The system_prompt is injected by the context guard and is not editable from the call."
                ),
            }
        )

    @action(detail=True, methods=["post"], url_path="test-call")
    def test_call(self, request, pk=None):
        campaign = self.get_object()
        phone = normalise_indian_mobile(request.data.get("phone") or "")
        if phone is None:
            return Response({"detail": "Enter an Indian mobile number."}, status=status.HTTP_400_BAD_REQUEST)
        agent = getattr(campaign, "agent_profile", None)
        published = campaign.dograh_workflow_uuid or (agent and agent.dograh_workflow_uuid)
        if not published and not campaign.dograh_trigger_uuid:
            return Response(
                {"detail": "Publish the agent before placing a call."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        # Stacked dials to the same handset look like "no sound then cut" —
        # Plivo returns USER_BUSY before any TTS media attaches. Only block
        # recent attempts; older queued/in_progress rows are stale leftovers.
        from datetime import timedelta

        from django.utils import timezone

        recent_cutoff = timezone.now() - timedelta(minutes=3)
        CallRequest.objects.filter(
            organisation=campaign.organisation,
            lead__phone_e164=phone,
            status__in=("queued", "dialing", "in_progress"),
            created_at__lt=recent_cutoff,
        ).update(status="failed", skip_reason="stale_test_call", updated_at=timezone.now())
        active = CallRequest.objects.filter(
            organisation=campaign.organisation,
            lead__phone_e164=phone,
            status__in=("queued", "dialing", "in_progress"),
            created_at__gte=recent_cutoff,
        ).exists()
        if active:
            return Response(
                {
                    "detail": (
                        "A call to this number is already ringing or in progress. "
                        "Wait for it to finish before testing again."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )
        lead, _created = Lead.objects.get_or_create(
            organisation=campaign.organisation,
            phone_e164=phone,
            defaults={"name": request.data.get("name") or "Test", "campaign": campaign},
        )
        call_request = CallRequest.objects.create(
            organisation=campaign.organisation,
            lead=lead,
            campaign=campaign,
            is_test=True,
            status="queued",
        )
        try:
            from apps.campaigns.locum_api import LOCUM_CAMPAIGN_ID, ensure_placeholder_for_call
        except ImportError:
            LOCUM_CAMPAIGN_ID = None
            ensure_placeholder_for_call = None  # type: ignore[assignment]

        if LOCUM_CAMPAIGN_ID and ensure_placeholder_for_call and str(campaign.id) == LOCUM_CAMPAIGN_ID:
            ensure_placeholder_for_call(campaign, call_request)
        CallPermission.objects.create(
            organisation=campaign.organisation, phone_e164=phone, is_permanent=True
        )
        # Dial in-process for test calls so a Celery outage can't leave the
        # UI stuck on "queued" with no ring. Always return JSON — an uncaught
        # Dograh/network error here used to become an HTML 500 and the UI
        # showed "JSON parse error / unrecognized token '<'".
        try:
            apply_decision(call_request, sync=True)
        except Exception as exc:  # noqa: BLE001 — surface dial failures as JSON
            call_request.refresh_from_db()
            if call_request.status not in ("failed", "skipped", "permission_expired"):
                call_request.status = "failed"
                call_request.skip_reason = "dial_error"
                call_request.save(update_fields=["status", "skip_reason", "updated_at"])
            return Response(
                {"detail": f"Could not place the call: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        call_request.refresh_from_db()
        return Response(CallRequestSerializer(call_request).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="import-contacts")
    def import_contacts(self, request, pk=None):
        """Upload contacts for outbound dialling.

        Body: { "contacts": [ {"phone": "...", "name": "..." }, ... ], "queue_calls": true }
        Creates leads (+ permanent permission) and optionally queues CallRequests.
        """
        campaign = self.get_object()
        raw = request.data.get("contacts") or []
        if not isinstance(raw, list) or not raw:
            return Response(
                {"detail": "Send a non-empty contacts array with phone numbers."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(raw) > 500:
            return Response({"detail": "Limit is 500 contacts per upload."}, status=status.HTTP_400_BAD_REQUEST)

        queue_calls = bool(request.data.get("queue_calls", True))
        created = 0
        updated = 0
        queued = 0
        skipped = 0
        errors: list[str] = []

        for index, row in enumerate(raw):
            if not isinstance(row, dict):
                skipped += 1
                continue
            phone = normalise_indian_mobile(str(row.get("phone") or row.get("Phone") or ""))
            if phone is None:
                skipped += 1
                errors.append(f"Row {index + 1}: invalid phone")
                continue
            name = str(row.get("name") or row.get("Name") or "").strip()[:200]
            lead, was_created = Lead.objects.get_or_create(
                organisation=campaign.organisation,
                phone_e164=phone,
                defaults={"name": name or "Contact", "campaign": campaign},
            )
            if was_created:
                created += 1
            else:
                updated += 1
                fields = []
                if name and lead.name != name:
                    lead.name = name
                    fields.append("name")
                if lead.campaign_id != campaign.id:
                    lead.campaign = campaign
                    fields.append("campaign")
                if fields:
                    lead.save(update_fields=[*fields, "updated_at"])

            CallPermission.objects.get_or_create(
                organisation=campaign.organisation,
                phone_e164=phone,
                defaults={"is_permanent": True},
            )

            if not queue_calls:
                continue
            call_request = CallRequest.objects.create(
                organisation=campaign.organisation,
                lead=lead,
                campaign=campaign,
                status="queued",
                is_test=False,
            )
            try:
                apply_decision(call_request, sync=False)
                queued += 1
            except Exception as exc:  # noqa: BLE001
                call_request.status = "failed"
                call_request.skip_reason = "queue_error"
                call_request.save(update_fields=["status", "skip_reason", "updated_at"])
                errors.append(f"{phone}: {exc}")

        return Response(
            {
                "created": created,
                "updated": updated,
                "queued": queued,
                "skipped": skipped,
                "errors": errors[:20],
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["post"], url_path="outbound-messages")
    def outbound_messages(self, request, pk=None):
        campaign = self.get_object()
        wa_message_id = (request.data.get("wa_message_id") or "").strip()
        if not wa_message_id:
            return Response({"detail": "wa_message_id is required."}, status=status.HTTP_400_BAD_REQUEST)
        phone = normalise_indian_mobile(request.data.get("phone") or "") or ""
        record, created = OutboundTemplateMessage.objects.get_or_create(
            wa_message_id=wa_message_id,
            defaults={"campaign": campaign, "phone_e164": phone},
        )
        if not created and record.campaign_id != campaign.id:
            return Response({"detail": "That message id is already linked to another campaign."}, status=409)
        return Response(
            {"wa_message_id": record.wa_message_id, "campaign": str(campaign.id), "phone_e164": record.phone_e164},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class InternalCampaignContextView(APIView):
    authentication_classes = []
    permission_classes = []

    def get(self, request, campaign_id):
        require_internal(request)
        campaign = (
            Campaign.objects.select_related("organisation", "context", "organisation__profile")
            .filter(pk=campaign_id, is_active=True)
            .first()
        )
        if campaign is None or not hasattr(campaign, "context"):
            return Response({"detail": "unknown campaign"}, status=status.HTTP_404_NOT_FOUND)
        business_name = brand_business_name(campaign)
        context = campaign.context
        facts = facts_block(context, business_name)
        prompt = compile_system_prompt(campaign)
        locum_templates = {}
        call_request_id = str(request.query_params.get("call_request_id") or "").strip()
        if call_request_id:
            from apps.campaigns.locum_api import LOCUM_CAMPAIGN_ID, ensure_placeholder_for_call, locum_payload
            from apps.campaigns.models import LocumInterest

            if str(campaign.id) == LOCUM_CAMPAIGN_ID:
                row = LocumInterest.objects.filter(call_request_id=call_request_id).order_by("-created_at").first()
                if row is None:
                    call = CallRequest.objects.filter(pk=call_request_id, campaign=campaign).first()
                    if call is not None:
                        row = ensure_placeholder_for_call(campaign, call)
                if row is not None:
                    payload = locum_payload(row)
                    job_block = f"Job for this call:\n{payload['facts']}"
                    facts = f"{facts}\n\n{job_block}"
                    prompt = prompt.rstrip() + f"\n\n{job_block}\n"
                    locum_templates = payload["templates"]
        safe_pitch = ""
        if (campaign.name or "").strip().lower() == "phonwa originals":
            safe_pitch = (
                "Phonwa भारतीय businesses के लिए AI voice agents बनाती है। "
                "ये दिन-रात calls संभालते हैं, हिंदी और अंग्रेज़ी दोनों में बात कर सकते हैं, "
                "और male तथा female दोनों voices उपलब्ध हैं। "
                "Reception, patient follow-up, sales और feedback — इन सब में मदद करते हैं। "
                "क्या मैं और detail बताऊँ?"
            )
        return Response(
            {
                "campaign_id": str(campaign.id),
                "prompt": prompt,
                "facts": facts,
                "handoff_message": context.handoff_message,
                "forbidden_topics": context.forbidden_topics or [],
                "competitors": context.competitors or [],
                "voice_model": voice_preset_for(campaign),
                "locum_templates": locum_templates,
                "safe_pitch": safe_pitch,
            }
        )


class InternalViolationView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        require_internal(request)
        campaign = Campaign.objects.filter(pk=request.data.get("campaign_id")).first()
        if campaign is None:
            return Response({"detail": "unknown campaign"}, status=status.HTTP_404_NOT_FOUND)
        call_request = None
        call_request_id = request.data.get("call_request_id") or ""
        if call_request_id:
            call_request = CallRequest.objects.filter(pk=call_request_id, campaign=campaign).first()
        violation = ContextViolation.objects.create(
            organisation=campaign.organisation,
            campaign=campaign,
            call_request=call_request,
            sentence=(request.data.get("sentence") or "")[:2000],
            reason=(request.data.get("reason") or "blocked")[:80],
        )
        return Response({"id": violation.id}, status=status.HTTP_201_CREATED)


class InternalInboundCallView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        require_internal(request)
        from apps.calls.services import open_inbound_call

        opened = open_inbound_call(
            caller_number=request.data.get("caller_number") or "",
            called_number=request.data.get("called_number") or "",
            provider_call_id=request.data.get("provider_call_id") or "",
        )
        if opened is None:
            return Response({"detail": "no inbound campaign for this number"}, status=status.HTTP_404_NOT_FOUND)
        return Response(opened)
