package com.nuvio.tv.core.sports

import jvm.*

import java.text.Normalizer
import kotlin.math.abs

private const val NEAR_MS = 3 * 60 * 60_000L
private const val STARTED_MS = 5 * 60 * 60_000L
private const val SOON_MS = 24 * 60 * 60_000L

private val BETWEEN = Regex("""\s+(?:vs?\.?|@|at|-|–|—)\s+""", RegexOption.IGNORE_CASE)

/** What a link's title says besides its teams. */
private val NOISE = setOf("hd", "fhd", "uhd", "sd", "4k", "1080p", "720p", "60fps", "live", "fc", "cf", "afc", "sc", "ac", "the", "club")

/** Names people use that are no part of the official one. */
private val NICKNAMES = mapOf(
    "man utd" to "manchester united", "man united" to "manchester united", "man city" to "manchester city", "spurs" to "tottenham hotspur",
    "wolves" to "wolverhampton wanderers", "psg" to "paris saint germain", "nottm forest" to "nottingham forest", "barca" to "barcelona",
    "atletico" to "atletico madrid", "inter" to "inter milan", "sixers" to "philadelphia 76ers", "niners" to "san francisco 49ers"
)

/** The words of [text] without accents, apostrophes and [NOISE]. Written out by hand: a list of channels has thousands of names. */
private fun words(text: String): List<String> {
    val plain = if (text.all { it.code < 128 }) text else Normalizer.normalize(text, Normalizer.Form.NFD)
    val found = ArrayList<String>(6)
    val word = StringBuilder()
    fun end() {
        if (word.isEmpty()) return
        word.toString().let { if (it !in NOISE) found += it }
        word.setLength(0)
    }
    for (c in plain.lowercase()) {
        if (c.isLetterOrDigit()) word.append(c) else if (c.isWhitespace() || c in "-./()&|:") end()
    }
    end()
    return found
}

private class Side(text: String) {
    val said = words(text)
    val known = NICKNAMES[said.joinToString(" ")]?.let(::words)
}

/** What a team can be called. */
private class Names(team: SportsTeam) {
    private val full = words(team.name)
    private val nick = words(team.short)
    private val place = if (full.size > nick.size && full.takeLast(nick.size) == nick) full.dropLast(nick.size) else emptyList()
    private val all = listOf(full, nick, place, team.abbreviation?.let(::words).orEmpty()).filter { it.isNotEmpty() }

    /** Everything [fit] finds: the names themselves and the beginnings of the full one. */
    val calls = (all + if (place.isEmpty()) full.indices.drop(1).map { full.subList(0, it) } else emptyList()).map { it.joinToString(" ") }

    /** 2 when [side] is one of the names, 1 when it is only the beginning of the full one, otherwise 0. */
    fun fit(side: Side): Int = when {
        side.said.isEmpty() -> 0
        side.said in all || side.known != null && side.known in all -> 2
        // "Tottenham" for "Tottenham Hotspur"; where a team has a place of its own, that is tried above and must be whole.
        place.isEmpty() && full.size > side.said.size && full.subList(0, side.said.size) == side.said -> 1
        else -> 0
    }
}

/** Finds the game that an entry of a link shows. The teams' names are taken apart once, not again for every entry. */
class GameMatcher(games: List<ScheduledGame>, private val now: Long) {
    private class Known(val game: ScheduledGame, val home: Names, val away: Names)

    /** The games by what their teams can be called, so that an entry is not compared with all of them. */
    private val known = HashMap<String, LinkedHashSet<Known>>().also { by ->
        games.forEach { game ->
            val one = Known(game, Names(game.home), Names(game.away))
            (one.home.calls + one.away.calls).forEach { by.getOrPut(it) { LinkedHashSet() } += one }
        }
    }

    /** The game, or null when none or more than one could be meant. */
    fun find(event: SportsEvent): ScheduledGame? {
        if (known.isEmpty()) return null
        val parts = event.title.split(BETWEEN)
        if (parts.size != 2) return null
        // "NFL | Bengals", "EPL: Tottenham": what stands before the first team is no part of it.
        val first = Side(parts[0].substringAfterLast('|').substringAfterLast(": "))
        val second = Side(parts[1].substringBefore('|').substringBefore('[').substringBefore(" - "))
        if (first.said.isEmpty() || second.said.isEmpty()) return null
        fun both(a: Int, b: Int) = if (a > 0 && b > 0) a + b else 0
        val near = setOfNotNull(first.said.joinToString(" "), first.known?.joinToString(" ")).flatMapTo(LinkedHashSet()) { known[it].orEmpty() }
        val close = near.mapNotNull { (it to maxOf(both(it.home.fit(first), it.away.fit(second)), both(it.away.fit(first), it.home.fit(second)))).takeIf { found -> found.second > 0 } }
        if (close.isEmpty()) return null
        val hint = " " + words("${event.group.orEmpty()} ${event.title}").joinToString(" ") + " "
        val hinted = Competitions.ALL.filter { competition -> competition.words.any { " $it " in hint } }.map { it.id }.toSet()
        val found = close.filter { (known, _) ->
            val game = known.game
            val soon = if (event.startsAt != null) abs(event.startsAt - game.startsAt) <= NEAR_MS else now - game.startsAt in -SOON_MS..STARTED_MS
            soon && (hinted.isEmpty() || game.competition in hinted)
        }
        val best = found.maxOfOrNull { it.second } ?: return null
        return found.singleOrNull { it.second == best }?.first?.game
    }
}

/** The game that [event] shows, or null when none or more than one could be meant. */
fun matchGame(event: SportsEvent, games: List<ScheduledGame>, now: Long): ScheduledGame? = GameMatcher(games, now).find(event)

/** The entry that shows each game, by the game's id: the first where there are several. */
fun matchGames(events: List<SportsEvent>, games: List<ScheduledGame>, now: Long): Map<String, SportsEvent> {
    val matcher = GameMatcher(games, now)
    val linked = HashMap<String, SportsEvent>()
    events.forEach { event -> matcher.find(event)?.let { linked.putIfAbsent(it.id, event) } }
    return linked
}
