from django.contrib import admin

from .models import Category, Product, ProductImage, Wishlist


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ('image', 'alt_text', 'is_primary', 'display_order')


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'is_active', 'created_at', 'updated_at')
    list_filter = ('is_active',)
    search_fields = ('name', 'slug', 'description')
    prepopulated_fields = {'slug': ('name',)}
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'sku',
        'category',
        'brand',
        'price',
        'discount_price',
        'stock_quantity',
        'is_available',
        'is_featured',
        'created_at',
    )
    list_filter = ('category', 'is_available', 'is_featured', 'brand')
    search_fields = ('name', 'sku', 'slug', 'brand', 'description')
    prepopulated_fields = {'slug': ('name',)}
    list_editable = ('stock_quantity', 'is_available', 'is_featured')
    readonly_fields = ('created_at', 'updated_at')
    autocomplete_fields = ('category',)
    inlines = (ProductImageInline,)


@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ('product', 'alt_text', 'is_primary', 'display_order', 'created_at')
    list_filter = ('is_primary',)
    search_fields = ('product__name', 'alt_text')
    readonly_fields = ('created_at',)
    autocomplete_fields = ('product',)


@admin.register(Wishlist)
class WishlistAdmin(admin.ModelAdmin):
    list_display = ('user', 'product', 'created_at')
    list_filter = ('created_at',)
    search_fields = ('user__email', 'user__username', 'product__name', 'product__sku')
    readonly_fields = ('created_at',)
    autocomplete_fields = ('user', 'product')
