import csv
from curl_cffi import requests

payload = {"columns": ["name"],
           "filter": [{"left": "type", "operation": "equal",
                       "right": "stock"}],
           "range": [0, 1500]}
r = requests.post("https://scanner.tradingview.com/indonesia/scan",
                  json=payload, timeout=20,
                  headers={"User-Agent": "Mozilla/5.0"})
kode = sorted({row["d"][0].split(":")[-1]
               for row in r.json().get("data", [])})
with open("tickers.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["kode"])
    for k in kode:
        w.writerow([k])
print("tickers.csv:", len(kode), "kode")
print(kode[:10])
