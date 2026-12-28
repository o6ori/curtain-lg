package lg

import com.nuvio.tv.R
import com.nuvio.tv.core.scout.ask.*
import com.nuvio.tv.domain.model.ContentType
import com.nuvio.tv.domain.model.MetaPreview
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/** Ask in your own words, as AskViewModel.kt and AskScreen.kt have it. With [keysOnly] it only takes keys. */
class AskSheet(
    private val service: AskService, private val door: AskDoor, private val vault: AskKeyVault, private val rows: AskRowsStore, private val runner: AskRunner,
    private val keysOnly: Boolean
) : ScoutSheet() {
    private enum class Stage { CHOOSE_AI, ASK, THINKING, RESULTS }
    private data class State(
        val stage: Stage = Stage.ASK, val chosen: AskProvider = AskProvider.OPENROUTER, val testing: Boolean = false, val said: String = "", val question: String = "",
        val rowName: String = "", val results: List<AskItem> = emptyList(), val seen: Boolean = false, val failure: String = "", val needsOk: AskNeedsOk? = null,
        val saved: Boolean = false, val note: String = "", val focused: String? = null, val clearing: Boolean = false, val suits: Boolean = true
    ) {
        val items get() = if (seen) results else results.filterNot(AskItem::seen)
        val seenCount get() = results.count(AskItem::seen)
    }

    private val state = MutableStateFlow(
        door.suits().let { suits ->
            val keys = vault.current()
            State(stage = if (keysOnly || !suits || keys.activeConfig == null) Stage.CHOOSE_AI else Stage.ASK, chosen = keys.active ?: AskProvider.OPENROUTER, suits = suits)
        }
    )
    private var asking: Job? = null

    override val page: Flow<SheetOut> = combine(state, vault.keys, combine(rows.rows, rows.recent, rows.recentArt, ::Triple)) { state, keys, (kept, recent, art) ->
        when (state.stage) {
            Stage.CHOOSE_AI -> choose(state, keys)
            Stage.THINKING -> SheetOut(
                Texts.say(R.string.scout_question_title), emptyList(), name = Texts.say(R.string.scout_question_thinking, ScoutWords.name(keys.active ?: state.chosen)), why = "“${state.question}”",
                about = Texts.say(R.string.scout_question_cancel_hint), loading = true
            )
            Stage.RESULTS -> results(state)
            Stage.ASK -> ask(state, keys, kept, recent, art)
        }.copy(inside = before(state) != null)
    }.distinctUntilChanged()

    private fun chip(kind: String, label: String, off: Boolean = false, on: Boolean = false, ask: String = "", key: String = "", given: String = "") = SheetItem(kind, key, label, off = off, on = on, ask = ask, given = given)

    private fun choose(state: State, keys: AskKeys): SheetOut {
        val name = ScoutWords.name(state.chosen)
        val has = state.chosen in keys.configs
        return SheetOut(
            Texts.say(R.string.scout_ai_title), sub = Texts.say(R.string.scout_ai_stored_lead), start = "ai",
            note = if (state.testing) Texts.say(R.string.scout_ai_testing) else state.said.ifEmpty { if (state.suits) state.failure else Texts.say(R.string.scout_question_error_kids) },
            rows = listOf(
                SheetRow("ai", "cards", AskProvider.entries.map {
                    SheetItem(
                        "ai", it.id, ScoutWords.name(it), ScoutWords.line(it), on = it == state.chosen,
                        mark = if (it == keys.active) Texts.say(R.string.scout_ai_in_use) else if (it in keys.configs) Texts.say(R.string.scout_ai_key_added) else ""
                    )
                }, live = true),
                SheetRow("does", "chips", listOfNotNull(
                    chip("key", Texts.say(R.string.scout_ai_add_title, name), ask = "key", key = state.chosen.id),
                    chip("phone", Texts.say(R.string.scout_question_settings_add)),
                    chip("test", Texts.say(R.string.scout_ai_test), off = state.testing).takeIf { has }, chip("drop", Texts.say(R.string.scout_ai_remove)).takeIf { has },
                    chip("ready", Texts.say(R.string.scout_question_title)).takeIf { !keysOnly && state.suits && keys.activeConfig != null }
                ))
            )
        )
    }

    private fun ask(state: State, keys: AskKeys, kept: List<AskSavedRow>, recent: List<String>, art: Map<String, List<String>>): SheetOut {
        val examples = listOf(R.string.scout_question_example_1, R.string.scout_question_example_2, R.string.scout_question_example_3, R.string.scout_question_example_4).map { bare(Texts.say(it)) }
        val asked = kept.map { row -> SheetItem("asked", row.question, row.question, Texts.say(R.string.scout_question_row_saved), row.items.firstNotNullOfOrNull { it.background ?: it.poster }) } +
            recent.filterNot { question -> kept.any { it.question.equals(question, ignoreCase = true) } }.map { SheetItem("asked", it, it, picture = art[it]?.firstOrNull()) }
        return SheetOut(
            Texts.say(R.string.scout_question_title), sub = Texts.say(R.string.scout_question_sent_to, ScoutWords.name(keys.active ?: state.chosen)), start = "field", note = state.failure,
            rows = listOf(
                SheetRow("field", "field", listOf(chip("ask", state.question.ifEmpty { Texts.say(R.string.scout_question_type_prompt) }, ask = "text", given = state.question))),
                SheetRow("try", "lines", examples.map { chip("asked", it, key = it) }, label = Texts.say(R.string.scout_question_try_these)),
                SheetRow("asked", "wide", asked, label = Texts.say(R.string.scout_question_you_asked)),
                SheetRow("does", "chips", listOfNotNull(
                    chip("changeAi", Texts.say(R.string.scout_question_change_ai)), chip("clear", Texts.say(R.string.scout_question_clear)).takeIf { recent.isNotEmpty() }
                ) + kept.map { chip("removeRow", Texts.say(R.string.scout_question_remove_row) + ": " + it.name, key = it.id) })
            ).filter { it.items.isNotEmpty() },
            dialog = state.needsOk?.let {
                val name = ScoutWords.name(it.provider)
                SheetDialog(
                    Texts.say(R.string.scout_consent_title, name), Texts.say(R.string.scout_consent_sub, name),
                    listOf(chip("close", Texts.say(R.string.scout_cancel)), chip("agree", Texts.say(R.string.scout_consent_ok))),
                    reading = it.prompt.user + "\n\n" + Texts.say(R.string.scout_consent_rules) + "\n" + it.prompt.system
                )
            } ?: SheetDialog(
                Texts.say(R.string.scout_question_clear_title), Texts.say(R.string.scout_question_clear_body),
                listOf(chip("close", Texts.say(R.string.scout_cancel)), chip("clearNow", Texts.say(R.string.scout_question_clear)))
            ).takeIf { state.clearing }
        )
    }

    private fun results(state: State): SheetOut {
        val item = state.items.firstOrNull { it.meta.id == state.focused } ?: state.items.firstOrNull()
        return SheetOut(
            state.rowName.ifBlank { state.question }, start = "found", name = item?.meta?.name.orEmpty(), background = item?.meta?.background, why = item?.reason.orEmpty(),
            about = item?.meta?.description.orEmpty(), facts = item?.let { listOfNotNull(ScoutWords.genre(it.meta.type == ContentType.SERIES), it.meta.releaseInfo?.take(4)).joinToString("  •  ") }.orEmpty(), note = state.note,
            rows = listOf(
                SheetRow("found", "wide", state.items.map { SheetItem("found", it.meta.id, it.meta.name, it.reason, it.meta.background ?: it.meta.poster) }, live = true),
                SheetRow("does", "chips", listOfNotNull(
                    chip("saveRow", Texts.say(if (state.saved) R.string.scout_question_row_saved else R.string.scout_question_save_row), off = state.saved, on = state.saved),
                    chip("seen", Texts.say(R.string.scout_question_show_watched, state.seenCount), on = state.seen).takeIf { state.seenCount > 0 && state.seenCount < state.results.size },
                    chip("newQuestion", Texts.say(R.string.scout_question_ask_again))
                ))
            ).filter { it.items.isNotEmpty() }
        )
    }

    override fun stand(kind: String, key: String) {
        when (kind) {
            "ai" -> AskProvider.fromId(key)?.let { look(it) }
            "found" -> state.update { it.copy(focused = key) }
        }
    }

    private fun look(provider: AskProvider) = state.update { if (it.chosen == provider) it else it.copy(chosen = provider, said = "") }

    override fun press(kind: String, key: String) {
        val now = state.value
        when (kind) {
            "ai" -> AskProvider.fromId(key)?.let { look(it); vault.select(it) }
            "test" -> vault.current().configs[now.chosen]?.let(::test)
            "phone" -> go(SheetWay("phone", ""))
            "drop" -> { vault.remove(now.chosen); door.withdraw(now.chosen); state.update { it.copy(said = "") } }
            "ready", "newQuestion" -> state.update { it.copy(stage = Stage.ASK, failure = "", question = if (kind == "newQuestion") "" else it.question) }
            "changeAi" -> state.update { it.copy(stage = Stage.CHOOSE_AI, failure = "", said = "") }
            "asked" -> ask(key)
            "clear" -> state.update { it.copy(clearing = true) }
            "clearNow" -> { state.update { it.copy(clearing = false) }; scope.launch { rows.clearRecent() } }
            "close" -> state.update { it.copy(clearing = false, needsOk = null) }
            "agree" -> now.needsOk?.let { door.agree(it.provider); ask(now.question) }
            "removeRow" -> scope.launch { rows.removeRow(key) }
            "seen" -> state.update { it.copy(seen = !it.seen) }
            "saveRow" -> scope.launch {
                val saved = rows.save(now.question, now.rowName, now.items)
                state.update { it.copy(saved = saved, note = if (saved) Texts.say(R.string.scout_question_saved_note) else Texts.say(R.string.scout_question_rows_full, ASK_MAX_SAVED_ROWS)) }
            }
            "found" -> now.results.firstOrNull { it.meta.id == key }?.meta?.let { goTitle(it.id, it.type == ContentType.SERIES, it.name, it.poster, it.background) }
        }
    }

    override fun given(kind: String, key: String, text: String) {
        if (kind == "ask") ask(text)
        if (kind == "key" && text.isNotBlank()) AskProvider.fromId(key)?.let {
            val config = AskConfig(it, text.trim())
            vault.save(config, makeActive = !keysOnly || vault.current().active == null)
            look(it)
            test(config, andGoOn = true)
        }
    }

    private fun test(config: AskConfig, andGoOn: Boolean = false) {
        state.update { it.copy(testing = true, said = "") }
        scope.launch {
            val answer = service.testKey(config)
            val good = answer is AskKeyTest.Good
            state.update {
                it.copy(
                    testing = false, said = if (answer is AskKeyTest.Failed) ScoutWords.failure(answer.failure) else Texts.say(R.string.scout_ai_test_good),
                    stage = if (good && andGoOn && !keysOnly && it.suits && it.stage == Stage.CHOOSE_AI) Stage.ASK else it.stage
                )
            }
        }
    }

    private fun ask(raw: String) {
        val question = raw.trim().take(ASK_MAX_QUESTION)
        if (question.isEmpty() || !state.value.suits) return
        asking?.cancel()
        state.update { it.copy(stage = Stage.THINKING, question = question, failure = "", needsOk = null, results = emptyList(), seen = false, saved = false, note = "", focused = null) }
        asking = scope.launch {
            when (val answer = runner.ask(question)) {
                is AskOutcome.Answer -> state.update {
                    it.copy(stage = Stage.RESULTS, rowName = answer.rowName, results = answer.items + answer.held, seen = answer.items.isEmpty() || answer.items.any(AskItem::seen))
                }
                is AskOutcome.NeedsOk -> state.update { it.copy(stage = Stage.ASK, needsOk = answer.ask) }
                is AskOutcome.Failed -> state.update { it.copy(stage = if (answer.failure == AskFailure.NO_KEY) Stage.CHOOSE_AI else Stage.ASK, failure = ScoutWords.failure(answer.failure)) }
            }
        }
    }

    /** Where Back goes within the page. */
    private fun before(now: State): Stage? = when {
        now.stage == Stage.THINKING || now.stage == Stage.RESULTS -> Stage.ASK
        now.stage == Stage.CHOOSE_AI && !keysOnly && now.suits && vault.current().activeConfig != null -> Stage.ASK
        else -> null
    }

    override fun back(): Boolean {
        val to = before(state.value) ?: return false
        asking?.cancel()
        state.update { it.copy(stage = to) }
        return true
    }

    private fun bare(text: String) = text.trim().trim('"', '“', '”', '„', '«', '»', '「', '」', '‘', '’', ' ')
}
