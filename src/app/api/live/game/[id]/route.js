import { NextResponse } from 'next/server'

export async function GET(request, { params }) {
  const id = params.id
  const { searchParams } = new URL(request.url)
  const league = searchParams.get('league') || 'NBA'
  try {
    if (league === 'NBA') {
      const res = await fetch(`http://127.0.0.1:5001/game/${id}`, { cache: 'no-store' })
      const data = await res.json()
      return NextResponse.json({ league, game: data })
    } else if (league === 'NCAA') {
      // TODO: call ncaa_api source
      return NextResponse.json({ league, game: null })
    } else {
      return NextResponse.json({ error: 'Unsupported league' }, { status: 400 })
    }
  } catch (e) {
    return NextResponse.json({ error: e?.message || 'fetch error' }, { status: 500 })
  }
}
