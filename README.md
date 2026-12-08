# Cliente público del Observatorio

Aplicación React/Vite independiente para consultar información pública del portal
de denuncias. Conserva el panel administrativo en `../front`.

El catálogo público muestra únicamente categorías de atención y contenido
informativo. No publica denuncias, datos personales ni evidencias. La API puede
configurarse en `.env` con `VITE_PUBLIC_API_URL`; por defecto usa
`http://localhost:8000/api/v1/publico`.

Los detalles se pueden abrir con `/catalogo/{id}` y también admiten acceso
directo por URL, recarga y navegación atrás/adelante del navegador.

## Ejecutar

```bash
npm install
npm run dev -- --port 5174
```

Inicia Laravel en `http://localhost:8000`. Los endpoints públicos son:

- `GET /api/v1/publico/catalogo`
- `GET /api/v1/publico/catalogo/{id}`
- `GET /api/v1/publico/informacion`

Estas consultas no envían `Authorization` ni requieren iniciar sesión. En la
pestaña Network, comprueba los códigos HTTP y que no exista ese encabezado.

## Área privada del cliente

- `POST /api/v1/cliente/registro` y `POST /api/v1/cliente/login`: crear cuenta e iniciar sesión.
- `GET/PATCH /api/v1/cliente/perfil`: consultar o editar el perfil autenticado.
- `GET/POST /api/v1/cliente/mis-registros`: consultar o crear denuncias propias.
- `GET /api/v1/cliente/mis-registros/{id}`: ver el detalle de una denuncia propia.
- `DELETE /api/v1/cliente/mis-registros/{id}`: cancelar una denuncia propia mediante baja lógica.
- `GET/POST /api/v1/cliente/reservaciones`: consultar o crear solicitudes de orientación autenticadas.
- `GET/DELETE /api/v1/cliente/reservaciones/{id}`: consultar o cancelar una solicitud propia.
- `POST /api/v1/cliente/reservaciones/{id}/pagos`: ejecutar una transacción de demostración para una reservación propia.
- `GET /api/v1/cliente/pagos`: consultar el historial de transacciones de la cuenta autenticada.
- `POST /api/v1/cliente/logout`: revocar el token actual.

El token se conserva solo en `sessionStorage` y el interceptor lo agrega a las
rutas privadas. Registro/login y los endpoints públicos no reciben
`Authorization`. `/mi-cuenta`, `/perfil`, `/mis-registros`, `/mis-reservaciones`
y `/mis-pagos` redirigen al login si no hay sesión. Las reservaciones quedan
asociadas al usuario del token; el cliente solo consulta o cancela las propias.
Una solicitud inicia como `Pendiente`; no confirma una cita. Los horarios
repetidos para la misma área y fecha se rechazan; solo se puede cancelar una
solicitud pendiente.

## Actividad 5.10: simulador educativo de pagos

- **Pasarela utilizada:** `Simulador educativo (sandbox compatible Stripe / PayPal / Mercado Pago)` implementado en el backend (`App\Services\SimulatedPaymentGateway`), sin comunicación directa desde el cliente hacia pasarelas externas.
- **Servicios / endpoints disponibles:**
  - `POST /api/v1/cliente/pedidos/{id}/pagos` (paga un pedido propio y lo actualiza a `Pagado`).
  - `POST /api/v1/cliente/apartados/{id}/pagos` (paga un apartado vigente propio y lo actualiza a `Confirmado`).
  - `POST /api/v1/cliente/reservaciones/{id}/pagos` (simula el pago de una reservación propia).
  - `GET /api/v1/cliente/pagos` y `GET /api/v1/cliente/pagos/usuario/{id}` (consulta el historial propio; bloquea con `403` si se solicita el ID de otro usuario).
- **Datos enviados desde el cliente HTTP:** `{ metodo, idempotency_key }` (`tarjeta_simulada`, `transferencia_simulada`, `paypal_simulado`, `tarjeta_fondos_insuficientes`, `tarjeta_simulada_rechazada`, `pasarela_error_comunicacion`). Campos sensibles como `monto`, `usuario_id`, `estado` y `numero_transaccion` están prohibidos en el request y los calcula el servidor.
- **Datos recibidos:** Registro completo del pago (`id`, `numero_transaccion` `TXN-...`, `metodo`, `pasarela`, `fecha_transaccion`, `monto`, `estado`, `referencia_pasarela`, `respuesta_pasarela`) junto con la operación actualizada.
- **Proceso de confirmación:** El backend valida token Sanctum, rol `Ciudadano`, pertenencia del registro, estado no cancelado/expirado, ausencia de pago previo aprobado y llave de idempotencia; invoca a la pasarela, registra el intento en `pagos_cliente` y, si se aprueba, actualiza `estado_pago`, `metodo_pago`, `fecha_pago`, `referencia_bancaria`, `confirmacion_transaccion` y el estado de la operación (`Pagado` en pedidos, `Confirmado` en apartados).

## Actividad 5.7: selecciones temporales

El catálogo de este sistema contiene áreas de atención, no productos vendibles:
no existen precios, inventario ni una API de agenda. Por ello, las funciones
equivalentes son:

- **Mi selección:** guarda IDs de categorías y una cantidad informativa de 1 a 5
  personas interesadas por área. Muestra el total de personas, no un subtotal
  monetario.
- **Mis intereses:** lista temporal de categorías favoritas, con fecha de
  agregado.
- **Apartados:** preferencia temporal de área, fecha futura y horario. No
  consulta disponibilidad real ni confirma una cita.

Estos datos se guardan en `sessionStorage` bajo
`observatorio.public.selection.v1`, separados del token de cliente. Solo se
almacenan IDs y campos mínimos de selección; los nombres y descripciones se
recuperan del catálogo REST al cargar la página. Los datos sobreviven a recargas
en la misma pestaña, pero se eliminan al cerrarla. Se pueden quitar elementos,
ajustar la cantidad de personas, vaciar la selección y eliminar preferencias.
Al iniciar sesión, una preferencia temporal puede cargarse en el formulario de
`/mis-reservaciones` y enviarse como solicitud persistente a la API. La solicitud
almacena usuario autenticado, ID del área, fecha, horario, estado y comentarios;
los datos descriptivos del área se recuperan desde la API. La agenda no expone
disponibilidad en tiempo real ni confirma automáticamente las solicitudes. No se
implementan pedidos ni pagos porque este portal ofrece orientación, no vende
productos o servicios.

## Producción

Define `VITE_PUBLIC_API_URL` con la URL accesible del catálogo y
`VITE_API_BASE_URL` con la raíz `/api/v1` para autenticación y operaciones
privadas. Configura CORS en el backend con el origen donde se publique esta
aplicación. Las ilustraciones del catálogo se generan en el cliente porque las
categorías actuales no almacenan imágenes; no se exponen las evidencias privadas
de denuncias.
