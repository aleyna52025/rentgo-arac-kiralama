from django.conf import settings
from django.db import models


class ContactMessage(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=150)
    message = models.TextField(max_length=3000)
    branch = models.ForeignKey("vehicles.Branch", verbose_name="şube", null=True, blank=True,
                               on_delete=models.SET_NULL, related_name="messages")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, verbose_name="gönderen müşteri", null=True, blank=True,
                             on_delete=models.SET_NULL, related_name="messages")
    reservation = models.ForeignKey("reservations.Reservation", verbose_name="rezervasyon", null=True, blank=True,
                                    on_delete=models.SET_NULL, related_name="messages")
    reply = models.TextField("yanıt", max_length=3000, blank=True)
    replied_at = models.DateTimeField("yanıt tarihi", null=True, blank=True)
    replied_by = models.ForeignKey(settings.AUTH_USER_MODEL, verbose_name="yanıtlayan", null=True, blank=True,
                                   on_delete=models.SET_NULL, related_name="replied_messages")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["branch", "-created_at"])]

    def __str__(self):
        return f"{self.subject} ({self.email})"

    @property
    def is_answered(self):
        return bool(self.reply)
