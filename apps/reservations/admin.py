from django.contrib import admin

from .models import Coupon, ExtraService, Payment, Reservation, ReservationExtra

admin.site.register(ExtraService)
admin.site.register(Coupon)
admin.site.register(Payment)


class ReservationExtraInline(admin.TabularInline):
    model = ReservationExtra
    extra = 0


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "vehicle", "start_date", "end_date", "status", "total_price")
    list_filter = ("status",)
    inlines = [ReservationExtraInline]
