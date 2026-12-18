from django.contrib import admin

from .models import VehicleApplication


@admin.register(VehicleApplication)
class VehicleApplicationAdmin(admin.ModelAdmin):
    list_display = ("id", "brand", "model", "plate", "owner", "branch", "daily_price", "commission_rate", "status",
                    "created_at")
    list_filter = ("status", "branch")
    search_fields = ("plate", "brand", "model", "owner__email")
    raw_id_fields = ("owner", "vehicle", "reviewed_by")
