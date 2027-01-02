package com.nuvio.tv.core.sports

import jvm.*

import org.junit.Assert.assertTrue
import kotlin.test.Test

/** A link can list hundreds of games, and a Saturday has as many. On a TV stick all of this takes about 15 times as long. */
class MatchSpeedTest {
    @Test
    fun `hundreds of entries are matched with hundreds of games at once`() {
        val now = 1_800_000_000_000L
        val link = SportsLink.Direct("https://v/1", "v")
        fun team(n: Int) = SportsTeam("$n", "City Number $n Wanderers$n", "Wanderers$n", "CN$n")
        val games = (0 until 200).map { ScheduledGame("g$it", "ncaab", team(it), team(it + 1000), now, GamePhase.ON, null, null) }
        val events = (0 until 5000).map {
            SportsEvent("e$it", "City Number $it Wanderers$it vs City Number ${it + 1000} Wanderers${it + 1000}", null, null, "Games", link, "e$it", "events")
        }
        matchGames(events.take(5), games, now)
        val started = System.nanoTime()
        val matched = matchGames(events, games, now)
        val ms = (System.nanoTime() - started) / 1_000_000
        println("MATCHED ${matched.size} in $ms ms")
        assertTrue("took $ms ms", ms < 200)
        assertTrue(matched.size == 200)
    }
}
