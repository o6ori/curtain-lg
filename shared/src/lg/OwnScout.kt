package com.nuvio.tv.core.scout

import com.nuvio.tv.domain.model.ScoutPick

/** The Fire TV app can ask an AI service with the viewer's own key about moods and tags. Not on LG: these answer as if it is off. */
class ScoutAiTags {
    fun withTags(titles: Map<String, ScoutTasteTitle>, now: Long): Map<String, ScoutTasteTitle> = titles
    fun note(titles: Collection<ScoutTasteTitle>, series: (ScoutTasteTitle) -> Boolean, now: Long) = Unit
    suspend fun runIfDue() = Unit
}

class ScoutMoodAiState(val moods: Map<String, Checked> = emptyMap()) {
    class Checked(val checkedAt: Long)
}

class ScoutMoodAiStore {
    fun isOn(): Boolean = false
    fun read(profileId: Int): ScoutMoodAiState = ScoutMoodAiState()
    suspend fun rejected(answers: ScoutAnswers): Set<String> = emptySet()
    suspend fun rejected(feel: ScoutMixFeel): Set<String> = emptySet()
}

class ScoutMoodCheck {
    suspend fun runIfDue() = Unit
}

internal fun List<ScoutPick>.scoutWithoutRejected(rejected: Set<String>): List<ScoutPick> = this

class ScoutPicksAi {
    suspend fun sort(picks: List<ScoutPick>, now: Long): List<ScoutPick> = picks
}
