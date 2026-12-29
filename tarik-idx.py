from curl_cffi import requests
import json, os, sys, time
URL = "https://www.idx.co.id/primary/ListedCompany/GetTradingInfoSS"
OUT = "public/historical"
os.makedirs(OUT, exist_ok=True)
s = requests.Session(impersonate="chrome120")

def simpan(kode, rows):
    data = []
    for r in rows:
        data.append([r["Date"][:10], int(r["OpenPrice"]), int(r["High"]),
            int(r["Low"]), int(r["Close"]), int(r["Change"]),
            int(r["Volume"]), int(r["Value"]), int(r["Frequency"]),
            int(r["ForeignBuy"]), int(r["ForeignSell"])])
    with open(f"{OUT}/{kode}.json", "w") as f:
        json.dump(data, f, separators=(",", ":"))

def tarik(daftar):
    sisa = daftar[:]
    for putaran in range(1, 7):
        gagal = []
        for i, kode in enumerate(sisa):
            try:
                r = s.get(URL, params={"code": kode, "length": 260},
                          timeout=30, headers={"Referer": "https://www.idx.co.id/"})
                if r.status_code == 200 and r.text.lstrip().startswith("{"):
                    rows = r.json().get("replies") or []
                    if rows:
                        simpan(kode, rows)
                        print(kode, "OK", len(rows), flush=True)
                        time.sleep(0.8)
                        continue
                print(kode, r.status_code, flush=True)
            except Exception as e:
                print(kode, "err", e, flush=True)
            gagal.append(kode)
            time.sleep(0.8)
        print(f"putaran {putaran} selesai, sisa gagal {len(gagal)}", flush=True)
        sisa = gagal
        if not sisa:
            break
        time.sleep(45)
    print("GAGAL FINAL:", sisa)

if len(sys.argv) > 1:
    tarik(sys.argv[1:])
else:
    import csv
    with open("tickers.csv") as f:
        semua = [r["kode"] for r in csv.DictReader(f)]
    belum = [k for k in semua
             if not os.path.exists(f"{OUT}/{k}.json")]
    print(f"total {len(semua)} ticker, belum {len(belum)}", flush=True)
    tarik(belum)
