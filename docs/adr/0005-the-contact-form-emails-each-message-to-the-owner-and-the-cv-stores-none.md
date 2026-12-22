# 0005. The contact form emails each message to the owner, and the CV stores none

- Status: proposed
- Date: 2026-12-22
- Supersedes: none

## Context

The CV's plan gives visitors a contact form instead of a public address. A message holds personal data: a name, an email address, and whatever the visitor writes. The plan's law questions set the frame:

- Question 18, answered 2026-12-14: the basis is legitimate interest, answering a message that the visitor chose to send, with no checkbox.
- Question 19, answered 2026-12-22: a message stays in the owner's inbox until one year after the last message of its conversation. A Gmail filter labels the CV's messages, and on the first of each month the owner deletes the labelled conversations that have been quiet for eleven months or more.
- Question 20, answered 2026-12-22: the form is the one way to reach the owner about one's data. zigordev.com receives no mail: it has no MX record.

Four facts shaped the design:

- The CV holds no accounts, as [record 0002](0002-the-cv-holds-no-accounts-and-none-of-the-templates-examples.md) says, so no page of its own could show the owner stored messages without a sign-in.
- The notifications service already sends every product's email through Amazon SES in eu-west-1. It deletes an email's HTML and text 30 days after the email ends, and its reply-to too from [notifications#80](https://github.com/zigordev/notifications/pull/80) on. It keeps the subject, the sender, the recipient, the status and the attempts.
- Kafka keeps a request for 7 days, and the host keeps each database dump for 30 days.
- When an insert fails, the database driver's error repeats every value it was given, and `@zigordev/api` logs the whole error.

## Decision

- `POST /api/v1/contact-messages` saves each message as an `email.requested` event in the API's outbox. The notifications service emails it to the address in `CONTACT_INBOX`, with the visitor as the reply-to, and the owner reads and answers in Gmail.
- The CV has no table of messages. The outbox row goes as soon as Kafka takes it.
- The subject names no visitor. It carries the start of the request's id, so that each message is a conversation of its own in the inbox.
- No log line, metric or trace holds a visitor's name, address or words. A failed save is logged with the database's error code alone.
- Each visitor may send five messages an hour, counted in the API's memory by the address in Cloudflare's header `CF-Connecting-IP`. A hidden field that bots fill answers 202 and sends nothing.
- `CONTACT_INBOX` is personal data. It lives in Parameter Store at `/cv/CONTACT_INBOX`, which the owner stores, and the API does not start without it.
- The API sends nothing to the visitor.

## Consequences

- A visitor's words live in four places, each with its own end: the API's outbox for about a second, Kafka for 7 days, the notifications service for 30 days after the email ends and its dumps for 30 more, and the owner's inbox until a year after the conversation's last message. The privacy page says so.
- The owner has two chores: the Gmail filter, once, and a minute on the first of each month.
- A message that the notifications service fails to send is only logged, as `email.failed`. The visitor was already told that it went.
- The API answers before the email leaves, so a slow mail server never slows the form.
- The form emails the owner and nobody else, so it cannot send mail to strangers.
- The limit forgets at each deploy, and a visitor who changes address starts again. It holds back a person or a small script, not a botnet.

## Alternatives considered

- **A table of messages and a page to read them.** Everything would stay in the CV, but the page needs a sign-in, which record 0002 rules out, and the messages would have a second place to be deleted from.
- **A form service, such as Formspree.** No code, but a new vendor holding the messages, often outside the EU, and a new contract to read.
- **An address on the page, as a `mailto:` link.** The simplest, but bots harvest it, and question 20 chose the form over an address.
- **A copy of the message to the visitor.** It would show that the message arrived, but anyone could make the CV email any address.
- **A CAPTCHA, such as Cloudflare Turnstile.** It stops more bots, but asks every person for a task and adds a vendor's script to the page. The hidden field and the limit come first, and a CAPTCHA only if spam gets through them.
