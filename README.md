This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Shared whiteboards

Open [the drawing page](http://localhost:3000/mainpage) and click **Share** in the top right. Copy the board URL from the dialog. A second user can open the URL directly or click **Join** and paste it. Use the same server address in both browsers and HTTPS for access from another device. Anyone with the link can edit the board.

Once the status shows **Live**, finished strokes, shapes, moves, resizes, and undo removals appear in both sessions. Guests receive the current board when they connect or reconnect. In a shared session, Undo removes your most recent drawing from that tab.

The Next.js route at `/api/boards` accepts edits over HTTP POST and streams board snapshots using Server-Sent Events. Run a single long-lived Node.js instance for shared boards. Boards live in server memory and are cleared on restart. Inactive boards become eligible for cleanup after 24 hours. If you use a reverse proxy, allow streaming responses and disable buffering for this route.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
