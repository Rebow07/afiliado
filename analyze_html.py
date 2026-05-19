import re
import json

def analyze_coupons():
    print("--- Analyzing Coupons ---")
    with open("scratch_coupons.html", "r", encoding="utf-8") as f:
        html = f.read()
    
    # Check for "cupons", "cupom", "coupon"
    for term in ["cupom", "cupons", "coupon", "code", "desconto"]:
        matches = list(re.finditer(term, html, re.IGNORECASE))
        print(f"Found {len(matches)} occurrences of '{term}'")
        if matches:
            idx = matches[0].start()
            print(f"Sample '{term}':", html[idx-50:idx+150])
            print("-" * 50)

def analyze_json_payloads(filename):
    print(f"--- Analyzing JSON in {filename} ---")
    with open(filename, "r", encoding="utf-8") as f:
        html = f.read()
    
    # Let's search for script tags containing window.__PRELOADED_STATE__ or window.state or window.data
    # Or JSON content
    scripts = re.findall(r'<script[^>]*>(.*?)</script>', html, re.DOTALL)
    print(f"Found {len(scripts)} script tags")
    
    for i, script in enumerate(scripts):
        if "__PRELOADED_STATE__" in script or "window.state" in script or "window.data" in script or "best_sellers_position" in script:
            print(f"Script {i} contains key terms! Length: {len(script)}")
            # Print first 500 characters
            print(script[:500])
            print("-" * 50)
            
            # Let's see if we can extract JSON from it
            # Usually it's window.__PRELOADED_STATE__ = { ... }; or similar
            json_match = re.search(r'(__PRELOADED_STATE__|window\.state|window\.data)\s*=\s*(.*?);', script, re.DOTALL)
            if json_match:
                print("Found match with regex!")
                val = json_match.group(2).strip()
                print("JSON string length:", len(val))
                try:
                    # Try to parse it
                    data = json.loads(val)
                    print("Successfully parsed JSON! Root keys:", list(data.keys()))
                except Exception as e:
                    print("Failed to parse JSON using json.loads:", str(e)[:200])

if __name__ == "__main__":
    analyze_coupons()
    analyze_json_payloads("scratch_offers.html")
    analyze_json_payloads("scratch_bestsellers.html")
