const DEFAULT_MODEL = 'mistral'

function fallbackCommentary({ winner, loser }) {
  if (!winner || !loser) return 'New matchup ready. Pick the stronger hook.'
  if (winner.era !== loser.era) {
    return `${winner.artist} takes this one. ${winner.era} edges out ${loser.era} in this matchup.`
  }
  if (winner.style !== loser.style) {
    return `${winner.style} wins this round over ${loser.style}.`
  }
  return `${winner.title} wins on replay value and chorus impact.`
}

export async function generateBattleCommentary({ winner, loser, selectedEra, totalBattles }) {
  if (!winner || !loser) return fallbackCommentary({ winner, loser })

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4000)

  try {
    const response = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        temperature: 0.9,
        max_tokens: 60,
        messages: [
          {
            role: 'system',
            content:
              'You are a concise pop music battle commentator. Return one energetic sentence only (max 22 words), no hashtags, no emojis.',
          },
          {
            role: 'user',
            content: [
              `Winner: ${winner.title} by ${winner.artist}.`,
              `Loser: ${loser.title} by ${loser.artist}.`,
              `Era filter: ${selectedEra}.`,
              `Battles played so far: ${totalBattles}.`,
            ].join(' '),
          },
        ],
      }),
    })

    if (!response.ok) throw new Error('AI request failed')

    const data = await response.json()
    const text = String(data?.choices?.[0]?.message?.content || '')
      .trim()
      .replace(/\s+/g, ' ')

    if (/important notice|legacy text api|enter\.pollinations\.ai/i.test(text)) {
      return fallbackCommentary({ winner, loser })
    }

    if (!text) return fallbackCommentary({ winner, loser })

    return text.length > 180 ? `${text.slice(0, 177)}...` : text
  } catch {
    return fallbackCommentary({ winner, loser })
  } finally {
    clearTimeout(timeout)
  }
}
