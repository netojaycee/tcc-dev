import { Html, Head, Preview, Body, Container, Section, Text } from "@react-email/components";

interface OrderConfirmationEmailProps {
  orderId: string;
  name?: string;
}

export default function OrderConfirmationEmail({ orderId, name }: OrderConfirmationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your order is confirmed!</Preview>
      <Body style={{ background: "#f6f6f6", fontFamily: "sans-serif" }}>
        <Container style={{ background: "#fff", padding: 24, borderRadius: 8, maxWidth: 480 }}>
          <Section>
            <Text style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>Thank you for your order{name ? `, ${name}` : ""}!</Text>
            <Text style={{ fontSize: 16, marginBottom: 8 }}>Your order has been received and is being processed.</Text>
            <Text style={{ fontSize: 16, marginBottom: 8 }}>Order ID: <b>{orderId}</b></Text>
            <Text style={{ fontSize: 14, color: "#888" }}>We&apos;ll send another email when your order ships.</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
