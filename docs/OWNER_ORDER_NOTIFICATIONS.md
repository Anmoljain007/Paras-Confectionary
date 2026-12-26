# WhatsApp contact and order sharing

## Store WhatsApp

The public store WhatsApp contact is +91 78198 53356. The Navbar, homepage visit section and footer link directly to the store chat.

## Order details

After an order is recorded, the order confirmation page provides a `Send order details on WhatsApp` action. It opens a WhatsApp chat with a prefilled message containing the order number, timestamp, customer name, mobile number, optional email, order type, item names, variants, quantities, subtotal, delivery charge, total and delivery address or dine-in booking details.

The customer must review and press Send inside WhatsApp. A website cannot silently send a WhatsApp message from a visitor's browser. The storefront also displays the same WhatsApp number in its navigation, visit section and footer.

## Fully automatic owner notifications

To send messages without the customer pressing Send, the store needs a WhatsApp Business Platform/Cloud API account, a verified business phone number, approved message templates where required, and server-side credentials. These secrets must be stored in a protected backend environment, never in frontend code. The backend must save and validate the order before triggering a WhatsApp notification. This project intentionally does not include a public unauthenticated messaging endpoint.
