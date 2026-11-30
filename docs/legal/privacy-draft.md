DRAFT: not legal advice, not approved by Chinmay. Don't put it on the site until approved.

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
- **Some questions don't go to Groq at all.** If your question contains one of these words or phrases (in any letter case, and with their usual word forms, such as "refunded"), it is passed to the (invented) support team straight away, without the AI:
  - refund, money back, charged twice, double charge, overcharge or chargeback
  - hacked, someone accessed, suspicious login, fraud, steal, stole or stolen
  - human, real person, real people, agent, speak to someone or talk to someone
  - lose, lost, can't get, can't access or no longer have, together with 2FA, two-factor or authenticator
  - GDPR, personal data you hold or my data request
  - lawyer, sue, legal action or formal complaint

  A question that is empty or longer than 500 characters is turned away without the AI, and no question goes to Groq while the demo is paused.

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
- No cookies. This demo's own code sets none. [Confirm in Vercel settings that the host adds none]
- No analytics or tracking. The pages load no outside scripts. [Confirm in Vercel settings that Web Analytics and Speed Insights are off]
- Our code never logs your question. When the AI can't be reached, our server logs only the type of error and its status code, never your question or the answer.

## Logs kept by the host

[from Vercel settings]

## Legal basis and your rights

[to fill with a German privacy-policy generator or a lawyer: legal basis, your rights, the supervisory authority]
