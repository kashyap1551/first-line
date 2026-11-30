SUPERSEDED (30 Nov, Step 38): the privacy text now lives in lib/site-copy.ts (PRIVACY), approved by Chinmay as a draft. Edit it there, not here. This file is kept only as history.

Old first line: DRAFT: not legal advice, not approved by Chinmay. Don't put it on the site until approved.

# Privacy

FirstLine is a demo. Tallyfox, the company in it, is invented.

## Who is responsible

[NAME AND CONTACT: depends on Q7]

## What this demo collects

Only the question you type into the chat. It can be up to 500 characters long. We don't ask for your name, your email address or anything else.

Please don't type personal information into the chat.

## Where it goes

- **Our server on Vercel.** Your question goes to our server so it can be answered. The server uses it for that one request only and doesn't keep it afterwards: it isn't saved in a database or a file.
- **Groq, for the AI answer.** To write the answer, our server sends your question to Groq, together with a few of the demo's help articles and fixed instructions. We don't send your IP address, your browser details or any ID. Zero Data Retention is turned on for this project at Groq. Groq may process requests outside the EU, and any data it keeps is stored in the US. [What Groq keeps even with Zero Data Retention on: from Groq settings]
- Some questions skip the AI and go straight to the (invented) support team: for example, ones that mention a refund, hacking, GDPR or a lawyer, or that ask for a human. The same question in other words still goes to the AI. A question that is empty or longer than 500 characters is turned away without the AI, and no question goes to Groq while the demo is paused.

## What stays in your browser

The demo keeps a record in your browser's local storage (localStorage), so it can show your chat history, fill the "Team inbox" and "Billing" pages, and count the 20 demo questions per day. For each question it holds:

- the question and the time of the reply
- the answer, the help article it cites and the quoted sentence, or the reason it was passed to the team
- whether you clicked Yes or No
- whether the "Team inbox" marked it as done
- a random ID made in your browser

The record stays until you click "Clear demo data" or clear your browser data. The record itself is never sent to us.

## What we don't do

- No accounts and no login.
- One cookie only: after you enter the access code, the site sets the cookie `firstline_access` for 30 days, so you don't have to type the code again; it holds a check value made from the code, not the code itself, and nothing about you. [Confirm in Vercel settings that the host adds no cookies of its own]
- No analytics or tracking. The pages load no outside scripts. [Confirm in Vercel settings that Web Analytics and Speed Insights are off]
- Our code never logs your question. When the AI can't be reached, our server logs only the type of error and its status code, never your question or the answer.

## Logs kept by the host

[from Vercel settings]

## Legal basis and your rights

[to fill with a German privacy-policy generator or a lawyer: legal basis, your rights, the supervisory authority]
