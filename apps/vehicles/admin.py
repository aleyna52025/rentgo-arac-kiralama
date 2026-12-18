from django.contrib import admin

from .models import Branch, Category, Vehicle

admin.site.register(Category)
admin.site.register(Branch)


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = ("plate", "brand", "model", "mileage", "status", "daily_price", "category", "branch")
    list_filter = ("status", "category", "branch")
    search_fields = ("plate", "brand", "model")
