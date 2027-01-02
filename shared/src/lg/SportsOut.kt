package lg

import com.nuvio.tv.core.sports.*
import com.nuvio.tv.ui.screens.sports.*

/** The Sports page as plain JavaScript. A link's address often holds a key, so only its name goes out. */
private fun made(vararg values: Pair<String, dynamic>): dynamic {
    val out = js("({})")
    values.forEach { (name, value) -> out[name] = value }
    return out
}

private fun <T> List<T>.outEach(turn: (T) -> dynamic): Array<dynamic> = map(turn).toTypedArray()

private fun team(team: SportsTeam, points: Int?, followed: Boolean) = made(
    "key" to team.key, "name" to team.name, "short" to team.short, "abbreviation" to team.abbreviation, "logo" to team.logo,
    "points" to points, "followed" to followed
)

private fun game(game: ScheduledGame, choices: ScoreChoices) = made(
    "id" to game.id, "competition" to game.competition, "league" to Competitions.of(game.competition)?.name,
    "sport" to Competitions.of(game.competition)?.sport, "startsAt" to game.startsAt.toDouble(), "phase" to game.phase.name,
    "minute" to game.minute, "period" to game.period,
    "sides" to sides(game).outEach { (side, points) -> team(side, points.takeUnless { choices.hideScores }, side.key in choices.teams) }
)

private fun event(event: SportsEvent) = made(
    "id" to event.id, "title" to event.title, "startsAt" to event.startsAt?.toDouble(), "artwork" to event.artwork, "group" to event.group,
    "from" to event.source.name
)

private fun card(card: PageCard, choices: ScoreChoices) = made(
    "id" to card.id, "live" to card.live, "event" to card.event?.let(::event), "game" to card.game?.let { game(it, choices) }
)

internal fun filterOf(text: String): SportsFilter = when (text) {
    "all" -> SportsFilter.All
    "mine" -> SportsFilter.Mine
    else -> SportsFilter.Sport(text)
}

internal fun sportsOut(state: SportsUiState, filter: SportsFilter): dynamic = made(
    "rows" to pageRows(state, filter).outEach { row ->
        val title = row.title
        made(
            "key" to row.key, "cards" to row.cards.outEach { card(it, state.choices) },
            "title" to when (title) { PageRowTitle.Live -> "live"; PageRowTitle.Soon -> "soon"; is PageRowTitle.Named -> "name" },
            "name" to (title as? PageRowTitle.Named)?.name
        )
    },
    "featured" to featuredGames(state, filter).outEach { card(it, state.choices) },
    "sports" to sportsShown(state).toTypedArray(),
    "leagues" to Competitions.ALL.outEach { made("id" to it.id, "name" to it.name, "sport" to it.sport, "country" to it.country, "shown" to (it.id in state.choices.competitions)) },
    "teams" to state.choices.teams.entries.toList().outEach { made("key" to it.key, "name" to it.value) },
    "hideScores" to state.choices.hideScores, "hasKey" to state.hasGamesKey, "problem" to state.gamesProblem?.name,
    "links" to state.links.outEach { it.name }, "waiting" to state.waiting.toTypedArray(), "unreachable" to state.unreachable.toTypedArray(),
    "nothing" to state.nothing.toTypedArray(), "notNow" to state.notNow.toTypedArray(), "cut" to state.cut.toTypedArray(), "opening" to state.opening, "notPlaying" to state.notPlaying,
    "pairing" to state.pairing?.id
)

private fun request(request: LiveRequest) = made(
    "title" to request.title,
    "links" to request.links.outEach { link ->
        val headers = js("({})")
        link.headers.forEach { (name, value) -> headers[name] = value }
        made("url" to link.url, "name" to link.name, "headers" to headers)
    }
)

internal fun playOut(play: SportsPlay): dynamic =
    made("first" to request(play.request), "second" to play.second?.let(::request), "artwork" to play.artwork)

internal fun tableOut(groups: List<TableGroup>?): dynamic = groups?.outEach { group ->
    made("name" to group.name, "rows" to group.rows.outEach { made("position" to it.position, "team" to it.team, "record" to it.record, "points" to it.points) })
}
