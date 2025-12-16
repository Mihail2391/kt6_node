const axios = require("axios");

function extractJson(xml) {
  const m = xml.match(/<json>([\s\S]*?)<\/json>/);
  if (!m) throw new Error("No <json>...</json> in SOAP response");
  return JSON.parse(m[1]);
}

async function callGetValutes() {
  const soap = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <getValutes xmlns="http://cbr.proxy/" />
  </soap:Body>
</soap:Envelope>`;

  const r = await axios.post("http://127.0.0.1:8000/soap", soap, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });

  const json = extractJson(r.data);
  console.log("getValutes JSON:");
  console.log(json);
}

async function callGetValute() {
  const soap = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <getValute xmlns="http://cbr.proxy/">
      <code>R01235</code>
      <from>2023-03-01</from>
      <to>2023-03-15</to>
    </getValute>
  </soap:Body>
</soap:Envelope>`;

  const r = await axios.post("http://127.0.0.1:8000/soap", soap, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });

  const json = extractJson(r.data);
  console.log("getValute JSON:");
  console.log(json);
}

(async () => {
  await callGetValutes();
  await callGetValute();
})().catch(console.error);
