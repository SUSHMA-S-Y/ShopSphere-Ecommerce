from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = (
        'product',
        'user',
        'rating',
        'title',
        'is_verified_purchase',
        'created_at',
    )
    list_filter = ('rating', 'is_verified_purchase', 'created_at')
    search_fields = ('title', 'comment', 'product__name', 'user__email', 'user__username')
    readonly_fields = ('created_at', 'updated_at')
    autocomplete_fields = ('user', 'product')
