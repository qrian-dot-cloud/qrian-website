const fs = require("fs");

const csv = fs.readFileSync("Ring2.csv", "utf8").trim().split("\n");

const headers = csv[0].split(",");

const data = [];

for (let i = 1; i < csv.length; i++) {
  const values = csv[i].split(",");

  const obj = {};
  headers.forEach((h, index) => {
    obj[h.trim().toLowerCase()] = values[index]?.trim();
  });

  // extract time from filename
  const match = obj.filename?.match(/_(\d{4})\.mp4$/);
  if (match) {
    const t = match[1];
    obj.time = `${t.substring(0,2)}:${t.substring(2,4)}`;
  }

  data.push(obj);
}

fs.writeFileSync("Ring.json", JSON.stringify(data, null, 2));

console.log("JSON file created: Ring.json");