import shutil
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from products.models import Category, Product, ProductImage

SEED_CATEGORIES = [
    {
        'name': 'Electronics',
        'slug': 'electronics',
        'description': 'Audio, laptops & smart tech',
        'image': 'prod-laptop.jpg',
    },
    {
        'name': 'Fashion',
        'slug': 'fashion',
        'description': 'Modern everyday essentials',
        'image': 'prod-jacket.jpg',
    },
    {
        'name': 'Mobiles',
        'slug': 'mobiles',
        'description': 'Flagships & everyday 5G',
        'image': 'prod-smartphone.jpg',
    },
    {
        'name': 'Home Appliances',
        'slug': 'home-appliances',
        'description': 'Smart kitchen & living',
        'image': 'prod-espresso.jpg',
    },
    {
        'name': 'Beauty',
        'slug': 'beauty',
        'description': 'Skincare & daily rituals',
        'image': 'hero-fashion.jpg',
    },
    {
        'name': 'Sports',
        'slug': 'sports',
        'description': 'Running & outdoor gear',
        'image': 'prod-sneakers.jpg',
    },
    {
        'name': 'Books',
        'slug': 'books',
        'description': 'Design, tech & fiction',
        'image': 'prod-backpack.jpg',
    },
    {
        'name': 'Accessories',
        'slug': 'accessories',
        'description': 'Bags, watches & carry',
        'image': 'prod-backpack.jpg',
    },
]

SEED_PRODUCTS = [
    {
        'sku': 'AUR-001',
        'name': 'Auralis Pro ANC Wireless Headphones',
        'slug': 'auralis-pro-anc-wireless-headphones',
        'brand': 'Auralis',
        'category': 'electronics',
        'price': Decimal('349.00'),
        'discount_price': Decimal('249.00'),
        'stock_quantity': 24,
        'is_featured': True,
        'images': ['prod-headphones.jpg', 'hero-electronics.jpg', 'prod-laptop.jpg'],
        'description': 'Adaptive active noise cancellation with 40-hour battery life, brushed aluminum hinges, and ultra-plush memory foam ear cushions engineered for studio-grade clarity.',
        'specifications': {
            'Driver Size': '40 mm custom neodymium',
            'Noise Cancellation': 'Hybrid Adaptive ANC (up to -42 dB)',
            'Battery Life': '40 hrs (ANC on) / 55 hrs (ANC off)',
            'Connectivity': 'Bluetooth 5.4, USB-C, 3.5 mm AUX',
            'Weight': '254 g',
            'Warranty': '2-year manufacturer warranty',
        },
    },
    {
        'sku': 'VTX-016',
        'name': 'Vertex 16 Pro Titanium 5G (256GB)',
        'slug': 'vertex-16-pro-titanium-5g',
        'brand': 'Vertex',
        'category': 'mobiles',
        'price': Decimal('999.00'),
        'discount_price': Decimal('899.00'),
        'stock_quantity': 14,
        'is_featured': True,
        'images': ['prod-smartphone.jpg', 'hero-electronics.jpg', 'prod-watch.jpg'],
        'description': 'Grade-5 titanium chassis, 6.3-inch 120Hz OLED display, pro-grade triple camera array with 5x optical zoom, and all-day adaptive battery performance.',
        'specifications': {
            'Display': '6.3" LTPO OLED, 120 Hz, 2600 nits',
            'Storage': '256 GB UFS 4.0',
            'Rear Camera': '48 MP main + 12 MP ultra-wide + 12 MP 5x',
            'Processor': 'Octa-core 3 nm flagship SoC',
            'Water Resistance': 'IP68 rated',
            'Warranty': '1-year hardware warranty',
        },
    },
    {
        'sku': 'AEB-014',
        'name': 'AeroBook 14" M-Series Ultrabook',
        'slug': 'aerobook-14-m-series-ultrabook',
        'brand': 'AeroBook',
        'category': 'electronics',
        'price': Decimal('1299.00'),
        'discount_price': Decimal('1149.00'),
        'stock_quantity': 9,
        'is_featured': True,
        'images': ['prod-laptop.jpg', 'hero-electronics.jpg', 'prod-headphones.jpg'],
        'description': 'Featherlight anodized aluminum laptop with 16GB unified memory, 512GB NVMe storage, crisp high-gamut display, and silent fanless thermals.',
        'specifications': {
            'Display': '14.2" IPS Retina, P3 wide color',
            'Memory': '16 GB unified RAM',
            'Storage': '512 GB PCIe NVMe SSD',
            'Battery Life': 'Up to 18 hours',
            'Ports': '2x USB-C Thunderbolt, MagCharge, 3.5 mm',
            'Weight': '1.28 kg',
        },
    },
    {
        'sku': 'CHR-003',
        'name': 'Chronos Fit 3 OLED Smartwatch',
        'slug': 'chronos-fit-3-oled-smartwatch',
        'brand': 'Chronos',
        'category': 'mobiles',
        'price': Decimal('279.00'),
        'discount_price': Decimal('219.00'),
        'stock_quantity': 3,
        'is_featured': True,
        'images': ['prod-watch.jpg', 'prod-smartphone.jpg', 'hero-electronics.jpg'],
        'description': 'Continuous heart-rate, sleep architecture tracking, dual-band GPS, 50m water resistance, and 7-day battery in a slim brushed graphite case.',
        'specifications': {
            'Case Size': '44 mm brushed aluminum',
            'Display': '1.75" Always-On AMOLED',
            'Sensors': 'Optical HR, SpO2, ECG, Barometer',
            'Water Resistance': '5 ATM (50 m)',
            'Battery Life': 'Up to 7 days typical use',
        },
    },
    {
        'sku': 'STR-101',
        'name': 'StrideFlow Cloud Running Sneakers',
        'slug': 'strideflow-cloud-running-sneakers',
        'brand': 'StrideFlow',
        'category': 'sports',
        'price': Decimal('155.00'),
        'discount_price': Decimal('118.00'),
        'stock_quantity': 32,
        'is_featured': True,
        'images': ['prod-sneakers.jpg', 'hero-fashion.jpg', 'prod-jacket.jpg'],
        'description': 'Responsive dual-density midsole paired with breathable engineered mesh and precision heel lock for daily mileage and city walking.',
        'specifications': {
            'Upper': 'Breathable recycled engineered mesh',
            'Midsole': 'Dual-density nitrogen-infused foam',
            'Heel Drop': '8 mm',
            'Weight': "248 g (Men's US 9)",
        },
    },
    {
        'sku': 'NTH-204',
        'name': 'Northline Structured Utility Bomber',
        'slug': 'northline-structured-utility-bomber',
        'brand': 'Northline',
        'category': 'fashion',
        'price': Decimal('185.00'),
        'discount_price': Decimal('139.00'),
        'stock_quantity': 18,
        'is_featured': True,
        'images': ['prod-jacket.jpg', 'hero-fashion.jpg', 'prod-sneakers.jpg'],
        'description': 'Water-repellent matte twill outer shell, tailored regular fit, brushed silver hardware, and insulated lining for effortless layering.',
        'specifications': {
            'Shell Fabric': '100% water-repellent technical twill',
            'Lining': 'Quilted breathable recycled polyester',
            'Fit': 'Tailored regular fit',
            'Care': 'Machine wash cold, gentle cycle',
        },
    },
    {
        'sku': 'ATL-001',
        'name': 'Barista One Compact Espresso Maker',
        'slug': 'barista-one-compact-espresso-maker',
        'brand': 'Atelier Home',
        'category': 'home-appliances',
        'price': Decimal('499.00'),
        'discount_price': Decimal('379.00'),
        'stock_quantity': 4,
        'is_featured': True,
        'images': ['prod-espresso.jpg', 'hero-home.jpg', 'prod-laptop.jpg'],
        'description': '15-bar precision pump, rapid PID thermoblock heating, commercial steam wand, and compact brushed stainless-steel footprint.',
        'specifications': {
            'Pump Pressure': '15-bar Italian pump',
            'Heating System': 'PID thermoblock (3-sec heat up)',
            'Water Tank': '1.8 L removable reservoir',
            'Power': '1560 W, 120V',
        },
    },
    {
        'sku': 'LUM-050',
        'name': 'Lumiere Peptide Hydration Serum Duo',
        'slug': 'lumiere-peptide-hydration-serum-duo',
        'brand': 'Lumiere',
        'category': 'beauty',
        'price': Decimal('82.00'),
        'discount_price': Decimal('64.00'),
        'stock_quantity': 45,
        'is_featured': False,
        'images': ['hero-fashion.jpg', 'prod-jacket.jpg', 'prod-backpack.jpg'],
        'description': 'Dermatologist-tested niacinamide serum and barrier-repair moisturizer formulated without fragrance or silicones for calm, luminous skin.',
        'specifications': {
            'Key Actives': '5% Niacinamide, Tri-Peptide Complex, HA',
            'Volume': '50 ml serum + 50 ml cream',
            'Formulation': 'Fragrance-free, vegan, cruelty-free',
        },
    },
    {
        'sku': 'AUR-009',
        'name': 'PulseSound True Wireless Earbuds',
        'slug': 'pulsesound-true-wireless-earbuds',
        'brand': 'Auralis',
        'category': 'mobiles',
        'price': Decimal('149.00'),
        'discount_price': Decimal('109.00'),
        'stock_quantity': 27,
        'is_featured': True,
        'images': ['prod-headphones.jpg', 'prod-smartphone.jpg', 'prod-watch.jpg'],
        'description': 'Crisp spatial audio drivers, dual-mic wind reduction, IPX5 sweat resistance, and compact matte charging case with Qi wireless charging.',
        'specifications': {
            'Drivers': '11 mm titanium-coated dynamic',
            'Battery Life': '8 hrs earbuds / 32 hrs with case',
            'Water Resistance': 'IPX5 sweat & splash resistant',
        },
    },
    {
        'sku': 'COR-010',
        'name': 'CoreForm Training Essentials Kit',
        'slug': 'coreform-training-essentials-kit',
        'brand': 'CoreForm',
        'category': 'sports',
        'price': Decimal('98.00'),
        'discount_price': Decimal('79.00'),
        'stock_quantity': 16,
        'is_featured': False,
        'images': ['prod-sneakers.jpg', 'prod-backpack.jpg', 'prod-watch.jpg'],
        'description': 'High-grip slate exercise mat, double-walled insulated steel bottle, and matte resistance bands built for home and studio workouts.',
        'specifications': {
            'Mat Thickness': '6 mm closed-cell TPE',
            'Bottle Capacity': '750 ml vacuum-insulated steel',
            'Total Weight': '1.65 kg',
        },
    },
    {
        'sku': 'PRH-011',
        'name': 'Modern Systems & Design Hardcover Trio',
        'slug': 'modern-systems-design-hardcover-trio',
        'brand': 'Presshouse',
        'category': 'books',
        'price': Decimal('74.00'),
        'discount_price': Decimal('58.00'),
        'stock_quantity': 21,
        'is_featured': False,
        'images': ['prod-backpack.jpg', 'hero-home.jpg', 'prod-laptop.jpg'],
        'description': 'Curated linen-bound collector edition exploring product craftsmanship, modern architecture, and clear decision-making frameworks.',
        'specifications': {
            'Binding': 'Smyth-sewn linen hardcover',
            'Pages': '960 pages total (3 volumes)',
            'Language': 'English',
        },
    },
    {
        'sku': 'ALD-012',
        'name': 'Nomad Full-Grain Leather Backpack',
        'slug': 'nomad-full-grain-leather-backpack',
        'brand': 'Alder & Co.',
        'category': 'accessories',
        'price': Decimal('220.00'),
        'discount_price': Decimal('168.00'),
        'stock_quantity': 11,
        'is_featured': True,
        'images': ['prod-backpack.jpg', 'hero-fashion.jpg', 'prod-laptop.jpg'],
        'description': 'Hand-finished cognac leather with padded 16-inch laptop sleeve, hidden passport pocket, and breathable sculpted shoulder straps.',
        'specifications': {
            'Material': 'Full-grain vegetable-tanned leather',
            'Laptop Sleeve': 'Fits up to 16" laptops',
            'Capacity': '22 Liters',
        },
    },
    {
        'sku': 'ATL-013',
        'name': 'Acoustic One Fabric Smart Speaker',
        'slug': 'acoustic-one-fabric-smart-speaker',
        'brand': 'Atelier Home',
        'category': 'home-appliances',
        'price': Decimal('199.00'),
        'discount_price': Decimal('149.00'),
        'stock_quantity': 19,
        'is_featured': False,
        'images': ['hero-home.jpg', 'prod-espresso.jpg', 'prod-headphones.jpg'],
        'description': '360-degree room-filling acoustics wrapped in acoustic-grade woven charcoal textile with brushed aluminum volume dial.',
        'specifications': {
            'Audio Output': '40 W RMS omnidirectional',
            'Connectivity': 'Wi-Fi 6, AirPlay 2, Bluetooth 5.3',
            'Warranty': '2-year warranty',
        },
    },
    {
        'sku': 'PUR-360',
        'name': 'PureAir 360 True HEPA Purifier',
        'slug': 'pureair-360-true-hepa-purifier',
        'brand': 'PureAir',
        'category': 'home-appliances',
        'price': Decimal('249.00'),
        'discount_price': Decimal('189.00'),
        'stock_quantity': 0,
        'is_featured': False,
        'images': ['prod-espresso.jpg', 'hero-home.jpg', 'prod-laptop.jpg'],
        'description': 'Medical-grade H13 HEPA filtration captures 99.97% of airborne particles with ultra-quiet 22dB sleep mode for rooms up to 480 sq ft.',
        'specifications': {
            'Coverage Area': 'Up to 480 sq ft',
            'Filter Grade': 'True HEPA H13 + Activated Carbon',
            'Noise Level': '22 dB (sleep) – 48 dB (turbo)',
        },
    },
    {
        'sku': 'ALD-015',
        'name': 'Solstice Polarized Acetate Sunglasses',
        'slug': 'solstice-polarized-acetate-sunglasses',
        'brand': 'Alder & Co.',
        'category': 'accessories',
        'price': Decimal('110.00'),
        'discount_price': Decimal('78.00'),
        'stock_quantity': 29,
        'is_featured': False,
        'images': ['hero-fashion.jpg', 'prod-backpack.jpg', 'prod-jacket.jpg'],
        'description': 'Hand-polished plant-based acetate frame fitted with anti-reflective polarized lenses providing 100% UV400 clarity.',
        'specifications': {
            'Frame Material': 'Bio-based cellulose acetate',
            'Lens Protection': 'Polarized UV400 + AR coating',
            'Lens Width': '51 mm',
        },
    },
    {
        'sku': 'KEY-075',
        'name': 'Keycraft 75 Wireless Mechanical Keyboard',
        'slug': 'keycraft-75-wireless-mechanical-keyboard',
        'brand': 'Keycraft',
        'category': 'electronics',
        'price': Decimal('165.00'),
        'discount_price': Decimal('129.00'),
        'stock_quantity': 13,
        'is_featured': True,
        'images': ['hero-electronics.jpg', 'prod-laptop.jpg', 'prod-headphones.jpg'],
        'description': 'Gasket-mounted hot-swappable 75% mechanical keyboard with tri-mode wireless connectivity, PBT keycaps, and acoustic dampening.',
        'specifications': {
            'Layout': '75% compact (82 keys + rotary knob)',
            'Switches': 'Pre-lubed tactile (hot-swappable 5-pin)',
            'Connectivity': '2.4 GHz, Bluetooth 5.2, USB-C',
            'Battery': '4000 mAh',
        },
    },
]


class Command(BaseCommand):
    help = 'Seed ShopSphere SQLite database with initial categories, products, and images.'

    def handle(self, *args, **options):
        src_images = Path(settings.BASE_DIR).parent / 'frontend' / 'public' / 'images'
        cat_media = Path(settings.MEDIA_ROOT) / 'categories'
        prod_media = Path(settings.MEDIA_ROOT) / 'products' / 'gallery'
        cat_media.mkdir(parents=True, exist_ok=True)
        prod_media.mkdir(parents=True, exist_ok=True)

        categories_map = {}
        for data in SEED_CATEGORIES:
            rel_path = ''
            src_file = src_images / data['image']
            if src_file.exists():
                dst_file = cat_media / data['image']
                if not dst_file.exists():
                    shutil.copy2(src_file, dst_file)
                rel_path = f'categories/{data["image"]}'

            cat, created = Category.objects.get_or_create(
                slug=data['slug'],
                defaults={
                    'name': data['name'],
                    'description': data['description'],
                    'image': rel_path or None,
                    'is_active': True,
                },
            )
            categories_map[data['slug']] = cat
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created category: {cat.name}'))

        created_count = 0
        for pdata in SEED_PRODUCTS:
            category = categories_map[pdata['category']]
            product, created = Product.objects.get_or_create(
                sku=pdata['sku'],
                defaults={
                    'category': category,
                    'name': pdata['name'],
                    'slug': pdata['slug'],
                    'brand': pdata['brand'],
                    'description': pdata['description'],
                    'price': pdata['price'],
                    'discount_price': pdata['discount_price'],
                    'stock_quantity': pdata['stock_quantity'],
                    'is_available': True,
                    'is_featured': pdata['is_featured'],
                    'specifications': pdata['specifications'],
                },
            )
            if created:
                created_count += 1

            if not product.images.exists():
                for idx, img_name in enumerate(pdata['images']):
                    src_file = src_images / img_name
                    if not src_file.exists():
                        continue
                    dst_name = f'{product.slug}-{idx + 1}-{img_name}'
                    dst_file = prod_media / dst_name
                    if not dst_file.exists():
                        shutil.copy2(src_file, dst_file)
                    ProductImage.objects.create(
                        product=product,
                        image=f'products/gallery/{dst_name}',
                        alt_text=f'{product.name} view {idx + 1}',
                        is_primary=(idx == 0),
                        display_order=idx,
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seed complete: {len(categories_map)} categories, '
                f'{Product.objects.count()} total products ({created_count} newly created).'
            )
        )
