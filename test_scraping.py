import urllib.request
import re
import ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
}

def test_scrape_coupons():
    url = "https://www.mercadolivre.com.br/cupons?source_page=mperfil#nav-header"
    print(f"Scraping coupons from {url}...")
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10, context=ctx) as response:
            html = response.read().decode('utf-8', errors='ignore')
            print("Coupons HTML fetched. Length:", len(html))
            
            # Let's search for coupon elements or codes
            # Coupons might be inside cards. Let's dump some snippet or write regex to find codes.
            # Example: codes are usually in uppercase, like "CUPOM10" or similar.
            # Let's write a simple regex or search for patterns.
            codes = re.findall(r'coupon-code[^>]*>([^<]+)', html)
            print("Found coupon codes using simple tag search:", codes)
            
            # Let's write the HTML to a scratch file to inspect if needed.
            with open("scratch_coupons.html", "w", encoding="utf-8") as f:
                f.write(html)
    except Exception as e:
        print("Error scraping coupons:", e)

def test_scrape_offers():
    url = "https://www.mercadolivre.com.br/ofertas?container_id=MLB779362-1&promotion_type=lightning#filter_applied=promotion_type&filter_position=2&is_recommended_domain=false&origin=scut"
    print(f"Scraping offers from {url}...")
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10, context=ctx) as response:
            html = response.read().decode('utf-8', errors='ignore')
            print("Offers HTML fetched. Length:", len(html))
            with open("scratch_offers.html", "w", encoding="utf-8") as f:
                f.write(html)
    except Exception as e:
        print("Error scraping offers:", e)

def test_scrape_bestsellers():
    url = "https://www.mercadolivre.com.br/mais-vendidos#menu=categories"
    print(f"Scraping best sellers from {url}...")
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10, context=ctx) as response:
            html = response.read().decode('utf-8', errors='ignore')
            print("Best Sellers HTML fetched. Length:", len(html))
            with open("scratch_bestsellers.html", "w", encoding="utf-8") as f:
                f.write(html)
    except Exception as e:
        print("Error scraping best sellers:", e)

if __name__ == "__main__":
    test_scrape_coupons()
    test_scrape_offers()
    test_scrape_bestsellers()
