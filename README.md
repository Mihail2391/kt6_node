<div align="center">

# 💱 CBR SOAP Proxy — KT6 NODE  
### *SOAP-клиент (Пользователь) ⇄ SOAP-прокси ⇄ SOAP-сервис ЦБ РФ*

███╗ ███╗ ███████╗ ███████╗ ██████╗
████╗ ████║ ██╔════╝ ██╔════╝ ██╔══██╗
██╔████╔██║ ███████╗ █████╗ ██║ ██║
██║╚██╔╝██║ ╚════██║ ██╔══╝ ██║ ██║
██║ ╚═╝ ██║ ███████║ ███████╗ ██████╔╝
╚═╝ ╚═╝ ╚══════╝ ╚══════╝ ╚═════╝

</div>

---

## 📌 Задание
**«Получение данных от ЦБ РФ»**

### Схема взаимодействия
- **SOAP-клиент (Пользователь)** → вызывает `getValutes`, `getValute`
- **SOAP-прокси (сервер + клиент)** → принимает SOAP, обращается к ЦБ РФ, возвращает JSON внутри SOAP
- **SOAP-сервис ЦБ РФ** → `GetCursOnDateXML`, `EnumValutesXML`, `GetCursDynamicXML`

---

## 📁 Структура проекта

kt6_node/
├─ client/
│ └─ client.js # SOAP-клиент (Пользователь)
├─ proxy/
│ └─ server.js # SOAP-прокси (сервер + клиент к ЦБ)
├─ package.json
└─ node_modules/



---

## ⚙️ Установка

```bash
npm i express axios xml2js
🚀 Запуск
1️⃣ Запуск SOAP-прокси (сервер)
Открой терминал №1:

bash
node proxy/server.js
Ожидаемый вывод:

SOAP Proxy started: http://127.0.0.1:8000/soap
2️⃣ Запуск SOAP-клиента (пользователь)
Открой терминал №2:

bash

node client/client.js
🔥 Результат работы
✅ getValutes
SOAP-клиент отправляет запрос getValutes в прокси.
Прокси обращается к ЦБ РФ (GetCursOnDateXML + EnumValutesXML)
Возвращается JSON-массив:

[
  { "code": "R01235", "name": "Доллар США", "value": 79.4495 },
  { "code": "R01239", "name": "Евро", "value": 93.2274 }
]
✅ getValute
SOAP-клиент отправляет запрос getValute(code, from, to)
Прокси обращается к ЦБ РФ (GetCursDynamicXML)
Возвращается JSON-массив:

[
  { "date": "2023-03-01", "value": 74.8932 },
  { "date": "2023-03-02", "value": 75.2513 }
]
Формат даты допускается произвольный (по условию задания).

🧪 Параметры запроса getValute
В файле client/client.js можно менять:

code — код валюты (пример: R01235 — USD)

from — дата начала периода

to — дата конца периода

🧠 Что делает прокси (кратко)
принимает SOAP-запрос на POST /soap

определяет операцию (getValutes или getValute)

выполняет SOAP-запросы к ЦБ РФ

парсит XML → формирует JSON

возвращает JSON внутри SOAP-ответа

👤 Автор
Mihail sD
KT6 NODE · SOAP · CBR Proxy