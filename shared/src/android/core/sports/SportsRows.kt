package com.nuvio.tv.core.sports

import jvm.*

/** One row of the Sports page. */
sealed interface SportsRow {
    val events: List<SportsEvent>

    data class Live(override val events: List<SportsEvent>) : SportsRow
    data class Soon(override val events: List<SportsEvent>) : SportsRow
    data class Group(val name: String?, override val events: List<SportsEvent>) : SportsRow
}

private const val HOUR_MS = 3_600_000L

/** The longest games, with overtime, are over by then. */
private const val GAME_MS = 5 * HOUR_MS
private const val AHEAD_MS = 7 * 24 * HOUR_MS

/** A game is not listed for longer than this after it began. An older date says when an entry was made, not when it is on. */
private const val LISTED_MS = 48 * HOUR_MS
private val ALWAYS_ON = setOf("tv", "channel")

fun SportsEvent.isLive(now: Long): Boolean = startsAt != null && startsAt <= now && now - startsAt < GAME_MS

/** The event without a start that cannot be one, so that it counts as something that is on. */
fun SportsEvent.withRealStart(now: Long): SportsEvent = if (startsAt != null && now - startsAt >= LISTED_MS) copy(startsAt = null) else this

fun sportsRows(all: List<SportsEvent>, now: Long): List<SportsRow> {
    val events = all.map { it.withRealStart(now) }
    val live = events.filter { it.isLive(now) }
    val soon = events.filter { it.startsAt != null && it.startsAt > now && it.startsAt - now < AHEAD_MS }.sortedBy { it.startsAt }
    val channels = events.filter { it.startsAt == null || (it.type.lowercase() in ALWAYS_ON && now - it.startsAt >= GAME_MS) }
        .groupBy { it.group }
    return buildList {
        if (live.isNotEmpty()) add(SportsRow.Live(live))
        if (soon.isNotEmpty()) add(SportsRow.Soon(soon))
        channels.filterKeys { it != null }.forEach { (name, those) -> add(SportsRow.Group(name, those)) }
        channels[null]?.let { add(SportsRow.Group(null, it)) }
    }
}
