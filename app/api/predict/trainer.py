import schedule
import time
import joblib
# pip3 install schedule
def train_all_stocks():
    print("Training started...")

    stocks = ["AAPL", "TSLA", "RELIANCE"]  # your list

    for stock in stocks:
        data = get_stock_data(stock)
        model = train_model(data)

        joblib.dump(model, f"models/{stock}.pkl")
        print(f"{stock} trained")

    print("Training done ✅")


# ⏰ Run every 24 hours
schedule.every(24).hours.do(train_all_stocks)

# Run once at start (optional)
train_all_stocks()

while True:
    schedule.run_pending()
    time.sleep(60)