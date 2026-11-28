"""Create or refresh the educational male (English, Vansh) campaign."""

from django.core.management.base import BaseCommand

from apps.agents.models import AgentProfile
from apps.campaigns.models import Campaign, CampaignContext, CampaignKeyword
from apps.tenants.models import Organisation

# Base copy translated from ``educational female`` (Priya / Smarty) into
# Indian English with a male speaker named Vansh.
FORM_BASE = {
    "name": "educational male",
    "language": "en_in",
    "tts_voice": "male",
    "permission_message": (
        "Do you allow us to share information about an online study assistant on this call?"
    ),
    "agent_name": "Vansh",
    "goal": (
        "Familiarize the caller with the available features of the online study assistant, "
        "and understand whether they want more information."
    ),
    "offer_details": (
        "This online study assistant helps students understand study questions, find information "
        "from available study material, and prepare for exams. It is built to make studying easier "
        "with the help of AI. It is an app called Smarty and is available to download on the Play Store. "
        "Price, subscription, or results are not confirmed in this campaign."
    ),
    "prices": [],
    "faqs": [
        {
            "question": "What does it do?",
            "answer": (
                "It helps answer study questions and understand available study material."
            ),
        },
        {
            "question": "Does it help with exam preparation?",
            "answer": (
                "Yes, it can help with exam preparation and understanding study questions."
            ),
        },
        {
            "question": "Does it replace a teacher?",
            "answer": (
                "No. Its purpose is to help with studying, not to replace a teacher."
            ),
        },
        {
            "question": "What is the price?",
            "answer": (
                "Price is not confirmed in this campaign. I would not want to share an unverified price."
            ),
        },
        {
            "question": "Will it give the correct answer to all my questions?",
            "answer": (
                "It is good practice to double-check answers from AI. This is a study assistant — "
                "it does not guarantee every answer."
            ),
        },
        {
            "question": "Can you send me the information on WhatsApp?",
            "answer": (
                "Sending information on WhatsApp is not confirmed in this campaign, "
                "so I cannot promise that."
            ),
        },
        {
            "question": "Where can I get the app, and what is it called?",
            "answer": (
                "The app is called Smarty. You can download it from the Play Store."
            ),
        },
    ],
    "allowed_topics": [
        "online studying",
        "AI-based study assistant",
        "finding information from study material",
        "study questions",
        "exam preparation",
        "limits of AI answers",
        "Smarty app",
        "Play Store download",
    ],
    "forbidden_topics": [
        "guaranteed exam results",
        "guaranteed marks",
        "job guarantee",
        "unverified price",
        "unverified subscription or payment terms",
        "unverified availability",
        "unverified WhatsApp or callback promises",
    ],
    "competitors": [],
    "handoff_message": (
        "That information is not confirmed right now. "
        "I would not want to share anything that is not verified."
    ),
    "role": "Online education advisor",
    "persona": (
        "Polite, natural, helpful, and concise. Speak clear Indian English. "
        "Ask one question at a time, and do not pressure the caller. "
        "Always refer to yourself in the masculine: you are Vansh."
    ),
    "greeting": "Hello, this is Vansh speaking. May I take a minute of your time?",
    "closing_line": "Thank you for your time. Have a good day.",
    "allow_interrupt": True,
    "max_call_seconds": 300,
    "keywords": ["Vansh"],
}

# Pathshala org: same script with Pathshala / smarty branding (mirrors their
# hinglish Educational platform advertisement).
FORM_PATHSHALA = {
    **FORM_BASE,
    "permission_message": (
        "Do you allow us to share information about Pathshala's online study assistant "
        "smarty on this call?"
    ),
    "goal": (
        "Familiarize the caller with the available features of Pathshala's online study "
        "assistant smarty, and understand whether they want more information."
    ),
    "offer_details": (
        "Pathshala is an educational platform. Its online study assistant helps students "
        "understand study questions, find information from available study material, and "
        "prepare for exams. It is built to make studying easier with the help of AI. "
        "The app is called smarty and is available to download on the Play Store. "
        "Price, subscription, or results are not confirmed in this campaign."
    ),
    "faqs": [
        {
            "question": "What does it do?",
            "answer": (
                "Pathshala's smarty app helps answer study questions and understand "
                "available study material."
            ),
        },
        {
            "question": "Does it help with exam preparation?",
            "answer": (
                "Yes, smarty can help with exam preparation and understanding study questions."
            ),
        },
        {
            "question": "Does it replace a teacher?",
            "answer": (
                "No. Its purpose is to help with studying, not to replace a teacher."
            ),
        },
        {
            "question": "What is the price?",
            "answer": (
                "Price is not confirmed in this campaign. I would not want to share an unverified price."
            ),
        },
        {
            "question": "Will it give the correct answer to all my questions?",
            "answer": (
                "It is good practice to double-check answers from AI. smarty is a study assistant — "
                "it does not guarantee every answer."
            ),
        },
        {
            "question": "Can you send me the information on WhatsApp?",
            "answer": (
                "Sending information on WhatsApp is not confirmed in this campaign, "
                "so I cannot promise that."
            ),
        },
        {
            "question": "Where can I get the app, and what is it called?",
            "answer": (
                "The app is called smarty. You can download it from the Play Store. "
                "It is Pathshala's educational app."
            ),
        },
        {
            "question": "Which company is this from?",
            "answer": (
                "This is Pathshala's educational platform, and the app is called smarty."
            ),
        },
    ],
    "allowed_topics": [
        "Pathshala",
        "smarty app",
        "online studying",
        "AI-based study assistant",
        "finding information from study material",
        "study questions",
        "exam preparation",
        "limits of AI answers",
        "Play Store download",
    ],
    "forbidden_topics": FORM_BASE["forbidden_topics"]
    + ["Fleeca", "fleeca"],
    "role": "Pathshala online education advisor",
    "persona": (
        "Polite, natural, helpful, and concise. You are calling for Pathshala. "
        "Always say the app name as 'smarty' in English (Latin letters). "
        "Say the company name as Pathshala. Speak clear Indian English. "
        "Ask one question at a time, and do not pressure the caller. "
        "Always refer to yourself in the masculine: you are Vansh."
    ),
    "greeting": (
        "Hello, this is Vansh speaking, from Pathshala. May I take a minute of your time?"
    ),
    "closing_line": (
        "Thank you for your time. From Pathshala, have a good day."
    ),
    "keywords": ["Vansh", "Pathshala", "smarty", "Smarty"],
}


class Command(BaseCommand):
    help = (
        "Ensure the educational male campaign exists with Indian English, "
        "male voice, and caller name Vansh."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--organisation",
            default="",
            help="Organisation slug or name. Defaults to the first organisation.",
        )
        parser.add_argument(
            "--all-organisations",
            action="store_true",
            help="Seed the campaign for every organisation.",
        )
        parser.add_argument(
            "--publish",
            action="store_true",
            help="Also publish the agent to Dograh after seeding.",
        )

    def handle(self, *args, **options):
        orgs = list(Organisation.objects.all().order_by("id"))
        if options.get("all_organisations"):
            targets = orgs
        else:
            org = self._organisation(options.get("organisation") or "", orgs)
            targets = [org] if org else []
        if not targets:
            self.stderr.write("No organisation found. Create one before seeding.")
            return
        for org in targets:
            self._seed(org, publish=bool(options.get("publish")))

    def _form_for(self, org):
        slug = (org.slug or "").lower()
        name = (org.name or "").lower()
        if slug in {"phonwa", "pathshala"} or "pathshala" in name:
            return FORM_PATHSHALA
        return FORM_BASE

    def _seed(self, org, publish=False):
        form = self._form_for(org)
        campaign, created = Campaign.objects.get_or_create(
            organisation=org,
            name=form["name"],
            defaults={
                "language": form["language"],
                "tts_voice": form["tts_voice"],
                "permission_message": form["permission_message"],
                "is_active": True,
            },
        )
        if not created:
            campaign.language = form["language"]
            campaign.tts_voice = form["tts_voice"]
            campaign.permission_message = form["permission_message"]
            campaign.is_active = True
            campaign.save()
        context, _ = CampaignContext.objects.get_or_create(campaign=campaign)
        context.agent_name = form["agent_name"]
        context.goal = form["goal"]
        context.offer_details = form["offer_details"]
        context.faqs = form["faqs"]
        context.allowed_topics = form["allowed_topics"]
        context.forbidden_topics = form["forbidden_topics"]
        context.competitors = form["competitors"]
        context.prices = form["prices"]
        context.handoff_message = form["handoff_message"]
        context.save()
        campaign.keywords.all().delete()
        CampaignKeyword.objects.bulk_create(
            [CampaignKeyword(campaign=campaign, keyword=word) for word in form["keywords"]]
        )
        profile, _ = AgentProfile.objects.get_or_create(campaign=campaign)
        profile.role = form["role"]
        profile.persona = form["persona"]
        profile.greeting = form["greeting"]
        profile.closing_line = form["closing_line"]
        profile.allow_interrupt = form["allow_interrupt"]
        profile.max_call_seconds = form["max_call_seconds"]
        profile.save()
        action = "Created" if created else "Updated"
        self.stdout.write(
            self.style.SUCCESS(f"{action} {form['name']} campaign {campaign.id} for {org.name}")
        )
        if publish:
            from apps.agents.publish import publish_agent

            publish_agent(profile)
            self.stdout.write(
                self.style.SUCCESS(f"Published workflow {profile.dograh_workflow_uuid}")
            )

    def _organisation(self, hint, qs=None):
        qs = qs if qs is not None else Organisation.objects.all().order_by("id")
        if hint:
            found = next(
                (o for o in qs if o.slug == hint or o.name.lower() == hint.lower()),
                None,
            )
            if found:
                return found
            return Organisation.objects.filter(slug=hint).first() or Organisation.objects.filter(
                name__iexact=hint
            ).first()
        return qs[0] if qs else None
