from django.core.management.base import BaseCommand

from store.models import Category, Product, TagDiscount


class Command(BaseCommand):
    help = 'Create PL Studio categories and sample products'

    def handle(self, *args, **options):
        tag_discounts = {
            'Bestseller': '10.00',
            'Essential': '20.00',
            'New': '70.00',
            'Limited': '90.00',
        }
        categories = [
            ('T-shirts', 'tshirts'),
            ('Outerwear', 'outerwear'),
            ('Bottoms', 'bottoms'),
            ('Accessories', 'accessories'),
            ('New arrivals', 'new-arrivals'),
        ]
        category_map = {}
        for name, slug in categories:
            category, _ = Category.objects.get_or_create(slug=slug, defaults={'name': name})
            category_map[slug] = category

        products = [
            ('Essential Heavyweight Tee', 'Washed cotton / White', '32', 'Bestseller', 'tshirts', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=85'),
            ('Utility Overshirt', 'Relaxed fit / Stone', '68', 'New', 'outerwear', 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=600&q=85'),
            ('Everyday Canvas Jacket', 'Heavy canvas / Black', '94', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=85'),
            ('Studio Logo Cap', 'Cotton twill / Black', '28', 'New', 'accessories', 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=600&q=85'),
            ('Studio Graphic Tee', 'Heavy cotton / Charcoal', '38', 'New', 'tshirts', 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=85'),
            ('Relaxed Fit Tee', 'Organic cotton / Black', '34', 'Essential', 'tshirts', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=85'),
            ('Everyday Long Sleeve', 'Soft jersey / Ecru', '42', 'New', 'tshirts', 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=600&q=85'),
            ('Core Pullover Hoodie', 'Brushed fleece / Grey', '76', 'Bestseller', 'outerwear', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=85'),
            ('Studio Zip Hoodie', 'Heavy fleece / Navy', '82', 'New', 'outerwear', 'https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=600&q=85'),
            ('Daily Crewneck', 'Cotton blend / Sand', '64', 'Essential', 'outerwear', 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=85'),
            ('Utility Coach Jacket', 'Water-resistant / Olive', '98', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=85'),
            ('Everyday Cargo Pant', 'Relaxed fit / Olive', '72', 'New', 'bottoms', 'https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=600&q=85'),
            ('Relaxed Denim Jean', 'Washed denim / Blue', '78', 'Essential', 'bottoms', 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=85'),
            ('Studio Track Pant', 'Cotton jersey / Black', '58', 'New', 'bottoms', 'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=600&q=85'),
            ('Rib Knit Beanie', 'Soft knit / Charcoal', '26', 'New', 'accessories', 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=600&q=85'),
            ('Daily Carry Pack', 'Durable canvas / Black', '64', 'Essential', 'accessories', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=85'),
            ('Daily Low Sneaker', 'Canvas / Off-white', '84', 'New', 'accessories', 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=600&q=85'),
            ('Crossbody Utility Bag', 'Lightweight nylon / Black', '46', 'Essential', 'accessories', 'https://images.unsplash.com/photo-1559563458-527698bf5295?auto=format&fit=crop&w=600&q=85'),
            ('Studio Layering Vest', 'Quilted shell / Stone', '88', 'New', 'new-arrivals', 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=85'),
            ('Studio Essentials Pouch', 'Utility nylon / Black', '24', 'Essential', 'accessories', 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=85'),
            ('Limited Drop Box Tee', 'Heavy cotton / Washed black', '42', 'Limited', 'tshirts', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=85'),
            ('After Hours Graphic Tee', 'Screen print / Vintage white', '44', 'Limited', 'tshirts', 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=85'),
            ('Archive Logo Tee', 'Organic cotton / Faded navy', '40', 'Limited', 'tshirts', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=85'),
            ('Midnight Heavyweight Tee', 'Oversized fit / Black', '46', 'Limited', 'tshirts', 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=600&q=85'),
            ('Fieldwork Long Sleeve', 'Ribbed jersey / Olive', '52', 'Limited', 'tshirts', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=85'),
            ('Signal Print Tee', 'Graphic cotton / Stone', '44', 'Limited', 'tshirts', 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=85'),
            ('Studio Number Tee', 'Relaxed cotton / Charcoal', '42', 'Limited', 'tshirts', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=85'),
            ('Night Shift Overshirt', 'Brushed twill / Black', '78', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=600&q=85'),
            ('Transit Work Jacket', 'Canvas shell / Deep olive', '108', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=85'),
            ('Archive Coach Jacket', 'Water-resistant / Slate', '102', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=85'),
            ('After Dark Zip Hoodie', 'Heavy fleece / Black', '88', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=85'),
            ('Studio Varsity Layer', 'Wool blend / Navy', '118', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=600&q=85'),
            ('Weekend Utility Vest', 'Quilted nylon / Sand', '92', 'Limited', 'outerwear', 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=85'),
            ('Monochrome Cargo Pant', 'Relaxed twill / Black', '86', 'Limited', 'bottoms', 'https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=600&q=85'),
            ('Washed Carpenter Jean', 'Rigid denim / Vintage blue', '92', 'Limited', 'bottoms', 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=85'),
            ('Track Club Pant', 'Cotton jersey / Graphite', '72', 'Limited', 'bottoms', 'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=600&q=85'),
            ('Utility Nylon Short', 'Lightweight nylon / Black', '56', 'Limited', 'bottoms', 'https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=600&q=85'),
            ('Straight Leg Studio Jean', 'Washed denim / Charcoal', '88', 'Limited', 'bottoms', 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=85'),
            ('Canvas Five Panel Cap', 'Cotton canvas / Forest', '34', 'Limited', 'accessories', 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=600&q=85'),
            ('Transit Crossbody Pack', 'Utility nylon / Black', '58', 'Limited', 'accessories', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=85'),
            ('Studio Leather Belt', 'Textured leather / Brown', '48', 'Limited', 'accessories', 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=600&q=85'),
            ('Everyday Metal Watch', 'Stainless steel / Silver', '96', 'Limited', 'accessories', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=85'),
            ('Rib Knit Watch Cap', 'Soft wool blend / Cream', '32', 'Limited', 'accessories', 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=600&q=85'),
            ('Limited Edition Layer', 'Seasonal overshirt / Ecru', '84', 'Limited', 'new-arrivals', 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=85'),
            ('Limited Drop Accessory Kit', 'Utility pouch set / Black', '36', 'Limited', 'accessories', 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=85'),
        ]

        created = 0
        seed_products_by_tag = {}
        for name, description, price, tag, category_slug, image in products:
            product, was_created = Product.objects.update_or_create(
                name=name,
                defaults={
                    'description': description,
                    'price': price,
                    'tag': tag,
                    'category': category_map[category_slug],
                    'image': image,
                },
            )
            created += was_created
            seed_products_by_tag.setdefault(tag, []).append(product)

        sample_count = 0
        for tag, percentage in tag_discounts.items():
            TagDiscount.objects.get_or_create(tag=tag, defaults={'percentage': percentage})
            seed_products = seed_products_by_tag.get(tag, [])
            if not seed_products:
                raise ValueError(f'No seed products are configured for the "{tag}" tag.')

            for index in range(1, 51):
                source = seed_products[(index - 1) % len(seed_products)]
                _, was_created = Product.objects.get_or_create(
                    name=f'{source.name} Sample {index:02d}',
                    defaults={
                        'description': source.description,
                        'price': source.price,
                        'tag': tag,
                        'category': source.category,
                        'image': source.image,
                    },
                )
                sample_count += was_created

        self.stdout.write(self.style.SUCCESS(
            f'Seeded {Category.objects.count()} categories and {Product.objects.count()} products '
            f'({created} base products and {sample_count} new tagged samples).'
        ))

