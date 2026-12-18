from django.db import transaction
from django.utils import timezone

from apps.core.exceptions import ConflictError

from .models import ContactMessage


def _full_name(user):
    return f"{user.first_name} {user.last_name}".strip() or user.email


@transaction.atomic
def create_customer_message(user, *, subject, message, reservation=None, branch=None):
    if reservation is not None:
        branch = reservation.pickup_branch
    return ContactMessage.objects.create(
        user=user, name=_full_name(user), email=user.email, subject=subject, message=message,
        reservation=reservation, branch=branch,
    )


@transaction.atomic
def reply_message(message_id, user, text):
    msg = ContactMessage.objects.select_for_update(of=("self",)).get(pk=message_id)
    if msg.reply:
        raise ConflictError("Bu mesaj zaten yanıtlanmış.", code="already_replied")
    msg.reply = text
    msg.replied_at = timezone.now()
    msg.replied_by = user
    msg.save(update_fields=["reply", "replied_at", "replied_by"])
    return msg
