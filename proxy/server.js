const express = require("express");
const axios = require("axios");
const xml2js = require("xml2js");

const app = express();
app.use(express.text({ type: "*/*" }));

const parser = new xml2js.Parser({
  explicitArray: false,
  ignoreAttrs: false,
  trim: true,
});

const CBR = "https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx";

// ---------- SOAP helpers ----------
function xmlEscape(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function soapOk(operation, jsonString) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <${operation}Response xmlns="http://cbr.proxy/">
      <json>${xmlEscape(jsonString)}</json>
    </${operation}Response>
  </soap:Body>
</soap:Envelope>`;
}

function soapFault(message) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <soap:Fault>
      <faultcode>500</faultcode>
      <faultstring>Internal Server Error</faultstring>
      <detail>${xmlEscape(message)}</detail>
    </soap:Fault>
  </soap:Body>
</soap:Envelope>`;
}

function asArray(x) {
  if (!x) return [];
  return Array.isArray(x) ? x : [x];
}

// рекурсивно собирает все значения по ключу
function findAllByKey(obj, key, out = []) {
  if (!obj || typeof obj !== "object") return out;
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (k === key) out.push(v);
    findAllByKey(v, key, out);
  }
  return out;
}

function normName(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

async function callCbr(action, bodyInnerXml) {
  const soap = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    ${bodyInnerXml}
  </soap:Body>
</soap:Envelope>`;

  const r = await axios.post(CBR, soap, {
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      SOAPAction: `http://web.cbr.ru/${action}`,
    },
  });

  return r.data;
}

// ---------- main endpoint ----------
app.post("/soap", async (req, res) => {
  try {
    const xmlIn = req.body || "";

    // ===== getValutes =====
    if (xmlIn.includes("getValutes")) {
      const now = new Date().toISOString();

      const xmlRatesRaw = await callCbr(
        "GetCursOnDateXML",
        `<GetCursOnDateXML xmlns="http://web.cbr.ru/">
           <On_date>${now}</On_date>
         </GetCursOnDateXML>`
      );

      const xmlEnumRaw = await callCbr(
        "EnumValutesXML",
        `<EnumValutesXML xmlns="http://web.cbr.ru/">
           <Seld>false</Seld>
         </EnumValutesXML>`
      );

      const ratesObj = await parser.parseStringPromise(xmlRatesRaw);
      const enumObj = await parser.parseStringPromise(xmlEnumRaw);

      // В GetCursOnDateXML реальные элементы лежат как ValuteCursOnDate (с Vname/Vcurs)
      const rateNodes = asArray(findAllByKey(ratesObj, "ValuteCursOnDate")[0]);
      const rateByName = new Map();

      for (const r of rateNodes) {
        const name = normName(r?.Vname);
        const value = Number(String(r?.Vcurs ?? "0").replace(",", "."));
        if (name && Number.isFinite(value)) {
          rateByName.set(name, value);
        }
      }

      // В EnumValutesXML лежит справочник с Vcode + Vname
      const enumNodes = asArray(findAllByKey(enumObj, "EnumValutes")[0]);

      const result = enumNodes
        .map(v => {
          const nameRaw = v?.Vname || "";
          const code = v?.Vcode || "";
          const value = rateByName.get(normName(nameRaw));
          return {
            code,
            name: nameRaw,
            value,
          };
        })
        .filter(x => x.code && x.name && typeof x.value === "number");

      res.set("Content-Type", "text/xml; charset=utf-8");
      return res.send(soapOk("getValutes", JSON.stringify(result)));
    }

    // ===== getValute =====
    if (xmlIn.includes("getValute")) {
      const code = (xmlIn.match(/<code>([\s\S]*?)<\/code>/)?.[1] || "").trim();
      const from = (xmlIn.match(/<from>([\s\S]*?)<\/from>/)?.[1] || "").trim();
      const to = (xmlIn.match(/<to>([\s\S]*?)<\/to>/)?.[1] || "").trim();

      const xmlDynRaw = await callCbr(
        "GetCursDynamicXML",
        `<GetCursDynamicXML xmlns="http://web.cbr.ru/">
           <FromDate>${from}</FromDate>
           <ToDate>${to}</ToDate>
           <ValutaCode>${code}</ValutaCode>
         </GetCursDynamicXML>`
      );

      const dynObj = await parser.parseStringPromise(xmlDynRaw);

      // динамика лежит как ValuteCursDynamic (с CursDate/Vcurs)
      const dynNodes = asArray(findAllByKey(dynObj, "ValuteCursDynamic")[0]);

      const result = dynNodes
        .map(v => ({
          date: String(v?.CursDate || "").split("T")[0],
          value: Number(String(v?.Vcurs ?? "0").replace(",", ".")),
        }))
        .filter(x => x.date);

      res.set("Content-Type", "text/xml; charset=utf-8");
      return res.send(soapOk("getValute", JSON.stringify(result)));
    }

    res.status(500).set("Content-Type", "text/xml; charset=utf-8");
    return res.send(soapFault("Unknown operation in request"));
  } catch (e) {
    console.error("SERVER ERROR:", e?.message || e);
    res.status(500).set("Content-Type", "text/xml; charset=utf-8");
    return res.send(soapFault(e?.message || String(e)));
  }
});

app.listen(8000, "127.0.0.1", () => {
  console.log("SOAP Proxy started: http://127.0.0.1:8000/soap");
});
