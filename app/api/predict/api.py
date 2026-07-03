
import base64
from time import time

import numpy as np
import pandas as pd
import yfinance as yf
import ta
import requests

from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_squared_error, mean_absolute_error

from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout

def data_retrival(stock, start, end):
    df = yf.download(stock, start=start, end=end)

    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)

    df = df.reset_index()
    return df

def add_technical_features(df):

    close = df['Close']

    df['SMA_10'] = ta.trend.sma_indicator(close, window=10)
    df['EMA_10'] = ta.trend.ema_indicator(close, window=10)
    df['MACD'] = ta.trend.macd(close)
    df['RSI'] = ta.momentum.rsi(close)

    return df

GNEWS_API_KEY = "396708923e4429912fc5d85116fd617a"

def get_news_data(stock_name, start, end):

    company_map = {
        "AAPL": "Apple",
        "TSLA": "Tesla",
        "GOOGL": "Google",
        "MSFT": "Microsoft"
    }

    company = company_map.get(stock_name, stock_name)

    url = "https://gnews.io/api/v4/search"

    params = {
        "q": f"{company} stock",
        "lang": "en",
        "max": 100,  # Increased max articles fetched
        "token": GNEWS_API_KEY
    }

    res = requests.get(url, params=params).json()
    articles = res.get("articles", [])

    print("Articles fetched:", len(articles))

    if len(articles) == 0:
        return pd.DataFrame(columns=["date","text"])

    news = []

    for a in articles:
        news.append({
            "date": a["publishedAt"][:10],
            "text": a["title"] + " " + str(a.get("description",""))
        })

    return pd.DataFrame(news)

from transformers import pipeline
sentiment_model = pipeline("sentiment-analysis", model="ProsusAI/finbert")

def compute_sentiment_probs(df_news):

    pos, neg, neu = [], [], []

    for text in df_news['text']:
        r = sentiment_model(text)[0]

        label = r['label'].upper()   # 🔥 FIX HERE
        score = r['score']

        if label == 'POSITIVE':
            pos.append(score)
            neg.append(0)
            neu.append(0)

        elif label == 'NEGATIVE':
            pos.append(0)
            neg.append(score)
            neu.append(0)

        else:  # NEUTRAL
            pos.append(0)
            neg.append(0)
            neu.append(score)

    df_news['pos'] = pos
    df_news['neg'] = neg
    df_news['neu'] = neu

    return df_news

def aggregate_sentiment_probs(df_news):

    if df_news.empty:
        return pd.DataFrame(columns=['date','pos','neg','neu'])

    # Already proper date now
    return df_news.groupby('date')[['pos','neg','neu']].mean().reset_index()

def merge_sentiment_probs(df, sentiment_df):

    df['Date'] = pd.to_datetime(df['Date']).dt.date

    if sentiment_df.empty:
        df['pos'], df['neg'], df['neu'] = 0, 0, 0
        return df

    sentiment_df['date'] = pd.to_datetime(sentiment_df['date']).dt.date

    df = pd.merge(df, sentiment_df, left_on='Date', right_on='date', how='left')

    # 🔥 FIX IS HERE
    df[['pos','neg','neu']] = df[['pos','neg','neu']].fillna(0)

    df.drop(columns=['date'], inplace=True)

    return df

def process_sentiment_m4(df):

    for col in ['pos','neg','neu']:
        df[col] = df[col].shift(1)
        df[col] = df[col].rolling(3).mean()

    df = df.ffill().bfill()
    return df

def dataframe_builder_pipeline(stock, start, end):

    df = data_retrival(stock, start, end)
    df = add_technical_features(df)

    news_df = get_news_data(stock, start, end)

    if not news_df.empty:
        news_df = compute_sentiment_probs(news_df)
        sentiment_df = aggregate_sentiment_probs(news_df)
        df = merge_sentiment_probs(df, sentiment_df)
    else:
        df['pos'], df['neg'], df['neu'] = 0,0,0
    # print(news_df[['text','pos','neg','neu']].head())
    for col in ['pos','neg','neu']:
        if col not in df.columns:
            df[col] = 0
    if not news_df.empty and all(col in news_df.columns for col in ['pos','neg','neu']):
        print(news_df[['text','pos','neg','neu']].head())
    else:
        print("No sentiment data")
    df = process_sentiment_m4(df)

    # Ensure sentiment columns are explicitly filled with 0 if they became all NaNs
    for col in ['pos', 'neg', 'neu']:
        if col in df.columns:
            df[col] = df[col].fillna(0)

    # 🔥 IMPORTANT: NO aggressive drop
    # df['pos'], df['neg'], df['neu'] = 0, 0, 0
    df = df.ffill().bfill()

    return df

def scale_features(df, feature_cols):
    scaler = MinMaxScaler()
    scaled = scaler.fit_transform(df[feature_cols])
    return scaled
def create_sequences(df, time_steps=30):

    X, y = [], []

    for i in range(len(df) - time_steps):
        X.append(df.iloc[i:i+time_steps].values)
        y.append(df.iloc[i+time_steps]['Close'])

    return np.array(X), np.array(y)

def build_lstm(input_shape):

    model = Sequential()

    model.add(LSTM(128, return_sequences=True, input_shape=input_shape))
    model.add(Dropout(0.3))

    model.add(LSTM(64))
    model.add(Dropout(0.2))

    model.add(Dense(1))

    model.compile(optimizer='adam', loss='mse')

    return model

def train_lstm(df, feature_cols):

    df = df.copy()
    df = df.ffill().bfill()

    # Ensure all feature columns are numeric and have no NaNs before scaling
    df[feature_cols] = df[feature_cols].fillna(0)

    scaled = scale_features(df, feature_cols)
    scaled_df = pd.DataFrame(scaled, columns=feature_cols)

    X, y = create_sequences(scaled_df)
    if len(X) == 0:
        raise ValueError("Not enough data to create sequences")
    split = int(len(X)*0.8)

    X_train, X_test = X[:split], X[split:]
    y_train, y_test = y[:split], y[split:]

    model = build_lstm((X_train.shape[1], X_train.shape[2]))

    model.fit(X_train, y_train, epochs=20, batch_size=32)
    # model.fit(X_train, y_train, epochs=2, batch_size=32)


    preds = model.predict(X_test)

    rmse = np.sqrt(mean_squared_error(y_test, preds))
    mae = mean_absolute_error(y_test, preds)

    # return rmse, mae, preds, y_test
    return model, rmse, mae, preds, y_test


def inverse_transform_data(scaled_data, original_data_series):
    scaler = MinMaxScaler()
    scaler.fit(original_data_series.values.reshape(-1, 1))
    return scaler.inverse_transform(scaled_data.reshape(-1, 1))

import matplotlib.pyplot as plt


def predict_future(model, df, feature_cols, days=5, time_steps=5):

    scaler = MinMaxScaler()
    scaled = scaler.fit_transform(df[feature_cols])

    scaled_df = pd.DataFrame(scaled, columns=feature_cols)

    last_seq = scaled_df.tail(time_steps).values

    predictions = []

    for _ in range(days):

        input_seq = last_seq.reshape(1, time_steps, len(feature_cols))
        pred = model.predict(input_seq, verbose=0)

        # 🔥 Convert back to real price
        dummy = np.zeros((1, len(feature_cols)))
        dummy[0][0] = pred[0][0]

        real_price = scaler.inverse_transform(dummy)[0][0]
        predictions.append(real_price)

        # Update sequence
        next_row = last_seq[-1].copy()
        next_row[0] = pred[0][0]

        last_seq = np.vstack((last_seq[1:], next_row))

    return predictions
# Inverse transform y_test and predictions to original scale
# original_close_prices = df['Close']

# from flask import Flask, request, send_file
# import yfinance as yf
# import matplotlib.pyplot as plt
# import io

# app = Flask(__name__)
# @app.route("/predict", methods=["POST"])
# def predict():
#     stock = request.json
#     df = dataframe_builder_pipeline(stock, "2023-01-01", "2026-04-10")

#     print(df[['Date','pos','neg','neu']])

#     rmse, mae, preds, y_test = train_lstm(df, M4_FEATURES)



#     y_test_original = inverse_transform_data(y_test, original_close_prices)
#     preds_original = inverse_transform_data(preds, original_close_prices)

# # Create a DataFrame for plotting
#     plot_df = pd.DataFrame({'Actual': y_test_original.flatten(), 'Predicted': preds_original.flatten()})

#     plt.figure(figsize=(14, 7))
#     plt.plot(plot_df['Actual'], label='Actual Prices', color='blue')
#     plt.plot(plot_df['Predicted'], label='Predicted Prices', color='red', linestyle='--')
#     plt.title('Stock Price Prediction vs. Actual Prices')
#     plt.xlabel('Time Steps')
#     plt.ylabel('Stock Price')
#     plt.legend()
#     plt.grid(True)
#     plt.show()

#     M4_FEATURES = [
#         'Close','Volume','SMA_10','EMA_10','MACD','RSI',
#         'pos','neg','neu'
#     ]

#     print("M4 RMSE:", rmse)
#     print("M4 MAE:", mae)

# if __name__ == "__main__":
#     app.run(debug=True)
def normalize_symbol(symbol):
    # If already has suffix → return as is
    if "." in symbol:
        return symbol
    
    # Default to NSE
    return symbol + ".NS"
from flask import Flask, request, send_file, jsonify
import yfinance as yf
import matplotlib
matplotlib.use('Agg')   # 🔥 IMPORTANT FIX
import matplotlib.pyplot as plt
import pandas as pd
import io
from flask_cors import CORS

app = Flask(__name__)
CORS(app)
M4_FEATURES = [
    'Close','Volume','SMA_10','EMA_10','MACD','RSI',
    'pos','neg','neu'
]


# @app.route("/predict", methods=["POST"])
# def predict():

#     data = request.json
#     stock = data.get("stock")

#     if not stock:
#         return jsonify({"error": "Stock not provided"}), 400

#     # Step 1: Data
#     df = dataframe_builder_pipeline(stock, "2023-01-01", "2026-04-10")

#     # Step 2: Train
#     rmse, mae, preds, y_test = train_lstm(df, M4_FEATURES)

#     # Step 3: Convert back
#     original_close_prices = df['Close']

#     y_test_original = inverse_transform_data(y_test, original_close_prices)
#     preds_original = inverse_transform_data(preds, original_close_prices)

#     # Step 4: Plot
#     plot_df = pd.DataFrame({
#         'Actual': y_test_original.flatten(),
#         'Predicted': preds_original.flatten()
#     })

#     plt.figure(figsize=(10,5))
#     plt.plot(plot_df['Actual'], label='Actual')
#     plt.plot(plot_df['Predicted'], linestyle='--', label='Predicted')
#     plt.legend()
#     plt.title(f"{stock} Prediction")
#     plt.xlabel("Time Steps")
#     plt.ylabel("Price")

#     # Step 5: Save image to memory
#     img = io.BytesIO()
#     plt.savefig(img, format='png')
#     img.seek(0)
#     plt.close()

#     print("RMSE:", rmse, "MAE:", mae)

#     # Step 6: Return image
#     return send_file(img, mimetype='image/png')


# if __name__ == "__main__":
#     app.run(debug=True)





# @app.route("/predict", methods=["POST"])
# def predict():
#     import time

#     start_time = time.time()
#     print("Start API")

#     print("Fetching data...")
#     try:
        
#         data = request.json
#         stock = data.get("stock")

#         print("Stock:", stock)

#         df = dataframe_builder_pipeline(stock, "2023-01-01", "2026-04-10")
#         print("Data ready")
#         print("Time:", time.time() - start_time)

#         print("Training...")
#         rmse, mae, preds, y_test = train_lstm(df, M4_FEATURES)
#         print("Training done")
#         print("Time:", time.time() - start_time)
#         original_close_prices = df['Close']

#         y_test_original = inverse_transform_data(y_test, original_close_prices)
#         preds_original = inverse_transform_data(preds, original_close_prices)

#         plot_df = pd.DataFrame({
#             'Actual': y_test_original.flatten(),
#             'Predicted': preds_original.flatten()
#         })

#         plt.figure()
#         plt.plot(plot_df['Actual'])
#         plt.plot(plot_df['Predicted'])

#         img = io.BytesIO()
#         plt.savefig(img, format='png')
#         img.seek(0)
#         plt.close()

#         return send_file(img, mimetype='image/png')

#     except Exception as e:
#         print("ERROR:", str(e))
#         return {"error": str(e)}, 500

@app.route("/predict", methods=["POST"])
def predict():
    try:
        print("Request received")

        data = request.json
        # stock = data.get("stock")
        stock = request.json.get("stock")
        stock = normalize_symbol(stock)         
        print("Stock:", stock)
        
        df = dataframe_builder_pipeline(stock, "2023-01-01", "2026-04-10")
        print("DF shape:", df.shape)
        if df.empty:
            return {"error": f"Invalid or unsupported stock: {stock}"}, 400
        # rmse, mae, preds, y_test = train_lstm(df, M4_FEATURES)
        model = None  # we need model from train_lstm
        model, rmse, mae, preds, y_test = train_lstm(df, M4_FEATURES)
        
        print("Training done")
        future_prices = predict_future(
            model,
            df,
            M4_FEATURES,
            days=5,       # predict next 5 days
            time_steps=30
        )
        # TEMP: skip inverse scaling
        # plot_df = pd.DataFrame({
        #     'Actual': y_test.flatten(),
        #     'Predicted': preds.flatten()
        # })
        original_close_prices = df['Close']

        y_test_original = inverse_transform_data(y_test, original_close_prices)
        preds_original = inverse_transform_data(preds, original_close_prices)

        plot_df = pd.DataFrame({
            'Actual': y_test_original.flatten(),
            'Predicted': preds_original.flatten()
        })

        # plt.figure()
        # plt.plot(plot_df['Actual'])
        # plt.plot(plot_df['Predicted'])

        # future_index = range(len(plot_df), len(plot_df) + len(future_prices))

        # plt.plot(future_index, future_prices, label="Future", linestyle="dotted")
        import io
        img = io.BytesIO()
        plt.savefig(img, format='png')
        img.seek(0)
        plt.close()
        plt.figure(figsize=(10,5))

        plt.plot(plot_df['Actual'], label='Actual', color='blue')
        plt.plot(plot_df['Predicted'], label='Predicted', linestyle='--', color='red')

        future_index = range(len(plot_df), len(plot_df) + len(future_prices))
        plt.plot(future_index, future_prices, label="Future", linestyle="dotted", color="green")

        plt.legend()
        plt.title(f"{stock} Prediction")

        # return send_file(img, mimetype='image/png')
        import base64

        img.seek(0)
        img_base64 = base64.b64encode(img.getvalue()).decode()

        return jsonify({
            "image": img_base64,
            # "future_prices": future_prices,
            "future_prices": [float(x) for x in future_prices],
            "rmse": float(rmse),
            "mae": float(mae),
            "last_date": str(df['Date'].iloc[-1])
        })

    except Exception as e:
        print("🔥 ERROR:", str(e))
        import traceback
        traceback.print_exc()
        return {"error": str(e)}, 500
if __name__ == "__main__":
    print("Starting Flask server...")
    app.run(debug=True, port=5000)

