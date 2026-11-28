"""Keep spoken replies inside the campaign facts.

This module has no model calls. The proxy and the tests both use it, so a
sentence that names a price, a competitor, or a forbidden topic is rejected
before any audio is generated.
"""

import re
import unicodedata

DIGIT_TABLE = str.maketrans("०१२३४५६७८९", "0123456789")
_DIGITS = frozenset("0123456789०१२३४५६७८९")
NUMBER_RE = re.compile(r"\d+(?:\.\d+)?")

HANDOFF_TOOL = {
    "type": "function",
    "function": {
        "name": "request_handoff",
        "description": (
            "Call this only when the caller's question cannot be answered from the facts "
            "without inventing a price, date, product, or policy. Do not call this when the "
            "offer, prices, or FAQs already cover the topic in different words."
        ),
        "parameters": {
            "type": "object",
            "properties": {"reason": {"type": "string"}},
            "required": ["reason"],
        },
    },
}

SAFE_FALLBACK = "I don't have the details of this call. A teammate will follow up with you."
ID_RE = re.compile(
    r"(CAMPAIGN_ID|CALL_REQUEST_ID):\s*"
    r"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"
)
ROUTE_RE = re.compile(r"(CALLER_NUMBER|CALLED_NUMBER|DIRECTION|PROVIDER_CALL_ID):\s*(\S+)")
MAX_TOKENS = 120


def message_text(message):
    content = message.get("content") or ""
    if isinstance(content, list):
        return " ".join(
            part.get("text", "") for part in content if isinstance(part, dict)
        )
    return str(content)


def extract_ids(messages):
    campaign_id = ""
    call_request_id = ""
    for message in messages or []:
        for kind, value in ID_RE.findall(message_text(message)):
            if kind == "CAMPAIGN_ID":
                campaign_id = value
            else:
                call_request_id = value
    return campaign_id, call_request_id


def extract_route(messages):
    """Caller and dialed number, present on an inbound call and empty on an outbound one."""
    found = {}
    for message in messages or []:
        for kind, value in ROUTE_RE.findall(message_text(message)):
            if value and not value.startswith("{"):
                found[kind] = value
    return found


def prepare_messages(messages, prompt):
    """Drop every incoming system message. The compiled prompt is the only one."""
    rest = [message for message in messages or [] if message.get("role") != "system"]
    return [{"role": "system", "content": prompt}, *rest]


# Clear end-of-call phrases (safe to match anywhere in the user turn).
DONE_RE = re.compile(
    r"("
    r"\b(that will be all|that'?s all|that is all|nothing else|no more questions|"
    r"goodbye|good bye|\bbye\b|that'?s it|that is it|no thanks|no thank you|"
    r"i'?m good|im good|all good|that'?s fine|nothing more|"
    r"not interested|no interest|hang up|cut the call|end the call|stop calling)\b"
    r"|और कुछ नहीं|कुछ नहीं(?!\s*सोच)|नहीं चाहिए|मुझे नहीं चाहिए|"
    r"बस इतना|बस हो गया|हो गया बस|रहने दो|"
    r"रुचि नहीं|इंटरेस्ट नहीं|कॉल मत कर|फोन मत कर|"
    r"अलविदा|गुड ?बाय|बाय|कॉल काट|कॉल काटो|फोन काट|फोन रख|काट दो|बंद करो|"
    r"अभी व्यस्त|व्यस्त हूँ|व्यस्त हूं"
    r"|\b(bas itna|bas ho gaya|ho gaya bas|aur kuch nahi|kuch nahi|"
    r"nahi chahiye|nahin chahiye|interested nahi|interest nahi|"
    r"rehne do|alvida|ok bye|cut (the )?call|hang up)\b"
    r")",
    re.IGNORECASE,
)

# Softer deferrals — only when they are the *last* clause (not mid-question).
SOFT_DONE_RE = re.compile(
    r"("
    r"\b(call me later|maybe later|not now|later please|call later)\b"
    r"|अभी नहीं|बाद में|बाद मे|छोड़ो|मत बताओ|मत बता"
    r"|\b(abhi nahi|baad mein|baad me|chhodo|mat batao|mat bata)\b"
    r")",
    re.IGNORECASE,
)

# The whole utterance is a refusal, with nothing else asked.
BARE_NO_RE = re.compile(r"^(no|nope|nah|nahi|nahin|na|नहीं|ना)[\s.!?।]*$", re.IGNORECASE)

# Whole-utterance thanks / soft close. Mid-turn "thank you, what about EMI?"
# still has a question so it will not match.
# "ठीक है very very thank you" and "ok bye thank you" are goodbyes.
# "thank you, what about the EMI?" is not: words after the thanks must be fillers.
_THANKS_LEAD = (
    r"ok|okay|ठीक है|ठीक|haan|haa|हाँ|हां|yes|ji|जी|bye|goodbye|good bye|"
    r"alvida|अलविदा|very|so|really|bahut|बहुत"
)
_THANKS_WORD = (
    r"thanks|thank you|thankyou|thx|धन्यवाद|शुक्रिया|थैंक्स|"
    r"dhanyavad|dhanyawad|dhanyavaad|shukriya|shukriyaa"
)
BARE_THANKS_RE = re.compile(
    rf"^(?:(?:{_THANKS_LEAD})[\s,]*)*"
    rf"(?:{_THANKS_WORD})"
    rf"(?:[\s,]+(?:{_THANKS_LEAD}))*"
    r"[\s.!?।]*$",
    re.IGNORECASE,
)

_CLAUSE_SPLIT = re.compile(r"[.!?।\n]+|,\s+")

WANT_RE = re.compile(
    r"("
    r"\b(yes|yeah|yep|sure|please|tell me|know more|more about|offer|sale|"
    r"what|how|price|delivery|return)\b"
    r"|हाँ|हां|बताओ|बताइए|बता दीजिए|और बता|कीमत|डिलीवरी|रिटर्न|सेल|ऑफर"
    r")",
    re.IGNORECASE,
)

FAREWELL_RE = re.compile(
    r"(आपके समय के लिए धन्यवाद|आपका दिन अच्छा|आपका दिन शुभ|"
    r"thank you for your time|have a (great|good|nice) day|"
    r"good\s*bye|\bgoodbye\b|take care|शुभ दिन|अलविदा)",
    re.IGNORECASE,
)


def _last_user_text(messages):
    last = ""
    for message in messages or []:
        if message.get("role") == "user":
            last = message_text(message)
    return last


def _last_assistant_text(messages):
    last = ""
    for message in messages or []:
        if message.get("role") == "assistant":
            last = message_text(message)
    return last


def _assistant_invited_more(text):
    """True when the bot just asked permission to continue / pitch.

    A bare "thank you" after that is usually polite acknowledgment (or noisy
    English STT), not a request to hang up.
    """
    text = (text or "").strip()
    if not text:
        return False
    if text.endswith(("?", "؟", "？")):
        return True
    return bool(
        re.search(
            r"("
            r"बता सकता|बता सकती|बता सकूँ|बताऊँ|बता दूँ|बता दूं|"
            r"क्या मैं|क्या आपके पास|क्या आप|"
            r"may I|can I|shall I|want me to|would you like|"
            r"tell you|fit हो सकता"
            r")",
            text,
            re.IGNORECASE,
        )
    )


def _tail_clauses(text, limit=2):
    """Last clause(s) — hangup words often arrive after earlier questions in STT."""
    parts = [p.strip() for p in _CLAUSE_SPLIT.split(text or "") if p and p.strip()]
    if not parts:
        return []
    return parts[-limit:]


def _utterance_is_done(text, *, soft=False, allow_bare_thanks=True):
    text = (text or "").strip()
    if not text:
        return False
    if DONE_RE.search(text):
        return True
    if soft and SOFT_DONE_RE.search(text):
        return True
    if BARE_NO_RE.match(text):
        return True
    if allow_bare_thanks and BARE_THANKS_RE.match(text):
        return True
    return bool(re.fullmatch(r"(bas|bass|बस)[\s.!?।]*", text, re.IGNORECASE))


def caller_is_done(messages):
    """The caller ended the conversation (goodbye, bare no, or bare thanks).

    Prefer the last clause so a stale/cumulative STT transcript that still
    contains an earlier question does not block hangup ("…age limit? धन्यवाद").
    """
    last = _last_user_text(messages).strip()
    if not last:
        return False
    # After "may I tell you more?", bare thanks is not a hangup.
    allow_thanks = not _assistant_invited_more(_last_assistant_text(messages))
    if _utterance_is_done(last, soft=False, allow_bare_thanks=allow_thanks):
        return True
    # Only the final clause: an earlier "धन्यवाद" before a new question is not done.
    tails = _tail_clauses(last, limit=1)
    if tails and _utterance_is_done(tails[0], soft=True, allow_bare_thanks=allow_thanks):
        return True
    # Last few words only (romanised STT often has no punctuation).
    words = last.split()
    if len(words) > 3:
        tail = " ".join(words[-4:])
        if _utterance_is_done(tail, soft=True, allow_bare_thanks=allow_thanks):
            return True
    return False


def is_farewell(text):
    """The model is signing off instead of calling the hang-up function."""
    return bool(FAREWELL_RE.search(text or ""))


def closing_line(instruction):
    """The one sentence the end-of-call node is supposed to speak."""
    marker = "Say this closing line verbatim and then stop:"
    if marker not in (instruction or ""):
        return ""
    return instruction.split(marker, 1)[1].strip()


def caller_wants_more(messages):
    """They agreed to hear the offer or asked a question. Do not hang up."""
    if caller_is_done(messages):
        return False
    last = _last_user_text(messages)
    if WANT_RE.search(last):
        return True
    # Polite "thank you" right after an invite question → continue the pitch.
    if BARE_THANKS_RE.match((last or "").strip()) and _assistant_invited_more(
        _last_assistant_text(messages)
    ):
        return True
    return False


def without_end_call(body):
    updated = dict(body)
    kept = []
    for tool in body.get("tools") or []:
        name = ((tool.get("function") or {}).get("name")) or ""
        if name == "done":
            continue
        kept.append(tool)
    updated["tools"] = kept
    return updated


def without_handoff(body):
    """Drop request_handoff so a yes / tell-me turn cannot dump the refusal line."""
    updated = dict(body)
    kept = []
    for tool in body.get("tools") or []:
        name = ((tool.get("function") or {}).get("name")) or ""
        if name == "request_handoff":
            continue
        kept.append(tool)
    if kept:
        updated["tools"] = kept
    else:
        # OpenAI rejects an empty tools array.
        updated.pop("tools", None)
        updated.pop("tool_choice", None)
    return updated


def closing_instruction(messages):
    """The end-of-call node. Its prompt must be spoken, not replaced with the facts."""
    for message in messages or []:
        if message.get("role") != "system":
            continue
        text = message_text(message)
        if "NODE_ROLE: closing" in text:
            return text
    return ""


def force_sampling(body, include_handoff=True):
    requested = body.get("max_tokens") or MAX_TOKENS
    try:
        requested = int(requested)
    except (TypeError, ValueError):
        requested = MAX_TOKENS
    tools = list(body.get("tools") or [])
    if include_handoff and not any(
        (tool.get("function") or {}).get("name") == "request_handoff" for tool in tools
    ):
        tools.append(HANDOFF_TOOL)
    updated = dict(body)
    updated["temperature"] = 0.2
    updated["max_tokens"] = min(requested, MAX_TOKENS)
    updated["tools"] = tools
    return updated


def numbers_in(text):
    cleaned = str(text or "").translate(DIGIT_TABLE)
    cleaned = re.sub(r"(?<=\d),(?=\d)", "", cleaned)
    found = set()
    for match in NUMBER_RE.finditer(cleaned):
        raw = match.group()
        found.add(raw)
        if "." in raw:
            found.add(raw.rstrip("0").rstrip("."))
    return found


def script_ok(text):
    for char in text or "":
        if char.isspace() or char.isdigit() or char in "₹.,!?;:'\"-()/&%+@#*:":
            continue
        code = ord(char)
        if 0x0041 <= code <= 0x024F or 0x0900 <= code <= 0x097F:
            continue
        if unicodedata.category(char).startswith(("P", "S", "N", "Z")):
            continue
        return False
    return True


def contains_term(sentence, term):
    term = (term or "").strip()
    if not term:
        return False
    if term.isascii():
        return re.search(rf"(?i)\b{re.escape(term)}\b", sentence) is not None
    return term.casefold() in sentence.casefold()


# Spoken amounts the digit check never saw ("पच्चीस हजार", "इक्कीस साल").
# Small conversational counts ("दो मिनट") are not claims.
_HI_NUM = {
    "शून्य": 0, "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पाँच": 5, "पांच": 5,
    "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ग्यारह": 11, "बारह": 12,
    "तेरह": 13, "चौदह": 14, "पंद्रह": 15, "सोलह": 16, "सत्रह": 17, "अठारह": 18,
    "उन्नीस": 19, "बीस": 20, "इक्कीस": 21, "बाईस": 22, "तेईस": 23, "चौबीस": 24,
    "पच्चीस": 25, "छब्बीस": 26, "सत्ताईस": 27, "अट्ठाईस": 28, "उनतीस": 29,
    "तीस": 30, "चालीस": 40, "पचास": 50, "साठ": 60, "सत्तर": 70, "अस्सी": 80,
    "नब्बे": 90, "अट्ठावन": 58, "अठ्ठावन": 58, "अठ्ठानवे": 98,
}
_EN_NUM = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60,
}
_MONEY_UNIT = r"(?:हज़ार|हजार|लाख|करोड़|करोड|रुपये|रुपया|रुपए|प्रतिशत|percent|thousand|lakh|crore)"
_CLAIM_RE = re.compile(
    rf"((?:[\d]+(?:\.[\d]+)?|{'|'.join(sorted(_HI_NUM, key=len, reverse=True))}|{'|'.join(sorted(_EN_NUM, key=len, reverse=True))})"
    rf"(?:\s+दशमलव(?:\s+(?:नौ|आठ|सात|छह|पाँच|पांच|चार|तीन|दो|एक|शून्य|\d))+)?"
    rf"\s+{_MONEY_UNIT})",
    re.IGNORECASE,
)
_AGE_RE = re.compile(
    r"(उम्र|आयु|आय|योग्य|शर्त|age|income|eligible).{0,40}?"
    r"([\d]+|इक्कीस|बाईस|तेईस|चौबीस|पच्चीस|तीस|चालीस|पचास|साठ|अट्ठावन|अठ्ठावन|अट्ठाईस)"
    r"|([\d]+|इक्कीस|बाईस|तेईस|चौबीस|पच्चीस|तीस|चालीस|पचास|साठ|अट्ठावन|अठ्ठावन|अट्ठाईस)\s*(?:साल|वर्ष)",
    re.IGNORECASE,
)


def _value_token(raw):
    raw = (raw or "").strip().translate(DIGIT_TABLE)
    if not raw:
        return ""
    if raw[:1].isdigit():
        return raw
    return str(_HI_NUM.get(raw) or _EN_NUM.get(raw.casefold()) or "")


def _grounded(surface, facts):
    """True when this amount is already written in the campaign facts."""
    facts = facts or ""
    folded = facts.casefold()
    piece = (surface or "").strip()
    if not piece:
        return True
    if piece.casefold() in folded:
        return True
    head = piece.split()[0]
    # "पचास" is grounded by "पचास हज़ार" in the facts. "पच्चीस" is not.
    if not head[:1].isdigit() and head.casefold() in folded:
        return True
    token = _value_token(head)
    if token and token in numbers_in(facts):
        return True
    if "दशमलव" in piece and head.casefold() in folded:
        return True
    return False


def invented_quantity(sentence, facts):
    """A price, rate, or age that the facts never stated.

    Conversational counts such as "दो मिनट" are left alone. A sentence is
    only rejected when it clearly states a new amount.
    """
    text = sentence or ""
    for match in _CLAIM_RE.finditer(text):
        if not _grounded(match.group(1), facts):
            return True
    if re.search(r"उम्र|आयु|आय|योग्य|शर्त|age|income|eligible", text, re.IGNORECASE):
        for match in _AGE_RE.finditer(text):
            surface = match.group(2) or match.group(3) or ""
            if surface and not _grounded(surface, facts):
                return True
    return False


def validate_sentence(sentence, facts, forbidden, competitors):
    if not script_ok(sentence):
        return False, "script"
    for competitor in competitors or []:
        if contains_term(sentence, competitor):
            return False, "competitor"
    for topic in forbidden or []:
        if contains_term(sentence, topic):
            return False, "forbidden_topic"
    allowed = numbers_in(facts)
    for number in numbers_in(sentence):
        if number not in allowed:
            return False, "unlisted_number"
    if invented_quantity(sentence, facts):
        return False, "unlisted_number"
    return True, ""


def _boundary_at(text, index):
    """True when this character ends a sentence.

    A dot between digits is a decimal (10.99 / १०.९९), not a full stop.
    A dot at the very end of the buffer is held, because the next token may
    still be the fractional part.
    """
    char = text[index]
    if char in "!?।":
        return True
    if char != ".":
        return False
    prev = text[index - 1] if index else ""
    nxt = text[index + 1] if index + 1 < len(text) else ""
    if prev in _DIGITS and (nxt in _DIGITS or nxt == ""):
        return False
    return True


def _next_boundary(text):
    for index, char in enumerate(text):
        if char in ".!?।" and _boundary_at(text, index):
            return index
    return None


def split_sentences(text):
    text = (text or "").strip()
    if not text:
        return []
    parts = []
    start = 0
    index = 0
    while index < len(text):
        if _boundary_at(text, index):
            nxt = text[index + 1 :]
            if not nxt or nxt[0].isspace():
                sentence = text[start : index + 1].strip()
                if sentence:
                    parts.append(sentence)
                start = index + 1
                while start < len(text) and text[start].isspace():
                    start += 1
                index = start
                continue
        index += 1
    tail = text[start:].strip()
    if tail:
        parts.append(tail)
    return parts


def take_complete(buffer):
    """Release only finished sentences.

    A decimal point inside a number (10.99, १०.९९) is not a sentence end.
    An unfinished tail, including a number that may still grow, stays buffered.
    """
    complete = []
    rest = buffer
    while rest:
        index = _next_boundary(rest)
        if index is None:
            break
        sentence = rest[: index + 1].strip()
        rest = rest[index + 1 :].lstrip()
        if sentence:
            complete.append(sentence)
    return complete, rest


def guard_text(text, facts, forbidden, competitors, handoff):
    kept = []
    violations = []
    for sentence in split_sentences(text):
        ok, reason = validate_sentence(sentence, facts, forbidden, competitors)
        if ok:
            kept.append(sentence)
            continue
        violations.append({"sentence": sentence, "reason": reason})
        kept.append(handoff)
        break
    return " ".join(kept).strip(), violations
