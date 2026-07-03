const csv = require("csvtojson");
const fs = require("fs");

csv()
  .fromFile("stocks.csv") // your downloaded file
  .then((jsonArray) => {
    const formatted = jsonArray.map((s) => ({
      name: s["NAME OF COMPANY"],
      symbol: s["SYMBOL"]
    }));

    fs.writeFileSync("stock.json", JSON.stringify(formatted, null, 2));
  });