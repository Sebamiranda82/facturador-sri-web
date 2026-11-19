# Arbitraje Cripto — ANUAR PROYECTOS
Calculadora y registro de operaciones de arbitraje cripto USDT, con facturación electrónica SRI.

## Flujo
USD → USDT (Binance P2P) → ARS (Binance P2P) → USD (cambio manual)

## Features v3.4
- 3 tipos de registro: Compra, Venta Binance, Venta Externa (código DDMMYYA)
- Saldos de USDT y ARS entre operaciones; comisión Binance editable (0.038%)
- Multi-usuario con localStorage
- Historial ordenado por fecha; exportación Excel por tipo de registro
- Facturación electrónica SRI (RIMPE Negocio Popular, IVA 0%) vía SRIFACTU
- Pestaña "Facturas SRI": secuencial desde MySQL, hora de Ecuador (UTC-5), lectura de Excel de transferencias
- Cotización dólar blue en tiempo real (dolarapi.com)

## Arquitectura de facturación
HTML → POST /arbitraje/factura (srifactu-servidor, Render) → firma XAdES-BES con .p12 desde MySQL (Railway) → SRI.
Keepalive en Render para evitar que el servidor se duerma.

## Uso
Abrir cripto_arbitraje.html en el navegador. Para facturar, SRIFACTU debe estar activo.

## Stack
HTML + CSS + JS vanilla · Tailwind CSS · SheetJS
