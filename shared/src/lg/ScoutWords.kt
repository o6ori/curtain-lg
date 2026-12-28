package lg

import com.nuvio.tv.R
import com.nuvio.tv.core.scout.*
import com.nuvio.tv.core.scout.ask.AskFailure
import com.nuvio.tv.core.scout.ask.AskProvider
import com.nuvio.tv.domain.model.ScoutPick
import com.nuvio.tv.ui.screens.scout.ScoutReadyTileState
import java.time.LocalDate
import java.util.Locale

/** The lines ScoutScreen.kt and its neighbours write next to their pictures. */
object ScoutWords {
    fun why(pick: ScoutPick, detail: ScoutPickDetail?, liked: Set<String>, everyone: Boolean = false, people: Int = 1): String =
        when (val why = scoutWhy(pick, detail, suitsEveryone = everyone, liked = liked, people = people)) {
            ScoutWhy.SuitsEveryone -> Texts.say(R.string.scout_why_everyone)
            ScoutWhy.SuitsBoth -> Texts.say(R.string.scout_why_both)
            is ScoutWhy.Close -> Texts.say(if (why.liked) R.string.scout_why_liked else R.string.scout_row_because_title, why.name)
            ScoutWhy.Finished -> Texts.say(R.string.scout_why_finished)
            ScoutWhy.Gem -> Texts.say(R.string.scout_why_gem)
            ScoutWhy.WellRated -> Texts.say(R.string.scout_why_well_rated)
            ScoutWhy.New -> Texts.say(R.string.scout_why_new)
        }

    fun facts(pick: ScoutPick, detail: ScoutPickDetail?): String = listOfNotNull(
        pick.released?.take(4)?.ifBlank { null },
        detail?.seasons?.let { if (detail.ended) Texts.counted("scout_meta_seasons_finished", it) else Texts.counted("scout_meta_seasons", it) },
        detail?.minutes?.takeIf { it > 0 }?.let { if (it < 60) Texts.say(R.string.scout_meta_minutes, it) else Texts.say(R.string.scout_meta_hours, it / 60, it % 60) },
        detail?.rating,
        pick.rating?.takeIf { it > 0f }?.let { ((it * 10).toInt() / 10.0).let { tenth -> if (tenth % 1.0 == 0.0) "${tenth.toInt()}.0" else "$tenth" } }
    ).joinToString("  •  ")

    fun genre(key: String): String? = ScoutSlices.byId("genre_$key")?.titleRes?.takeIf { it != 0 }?.let { Texts.say(it) }
    fun decade(key: String): String = Texts.say(R.string.scout_slice_decade, key)
    fun country(code: String): String = scoutRegionName(code, Locale.getDefault())
    fun genre(tv: Boolean): String = Texts.say(if (tv) R.string.type_series else R.string.type_movie)

    /** "A, B and C" as the app's language writes it. */
    fun list(names: List<String>): String {
        val tag = Locale.getDefault().toLanguageTag()
        val all = names.toTypedArray()
        return js("(function(){try{return new Intl.ListFormat(tag).format(all)}catch(e){return all.join(', ')}})()") as String
    }

    /** [parts] are Intl's names for what to show: { day: "numeric", month: "long" }. */
    private fun date(iso: String?, month: String): String? {
        val text = iso?.take(10)?.takeIf { runCatching { LocalDate.parse(it) }.isSuccess } ?: return null
        val tag = Locale.getDefault().toLanguageTag()
        return js("new Date(text + 'T12:00:00Z').toLocaleDateString(tag, { day: 'numeric', month: month, timeZone: 'UTC' })") as String
    }

    private fun month(day: LocalDate): String {
        val tag = Locale.getDefault().toLanguageTag()
        val text = day.toString()
        return js("new Date(text + 'T12:00:00Z').toLocaleDateString(tag, { month: 'long', timeZone: 'UTC' })") as String
    }

    fun countryRow(row: ScoutCountryRow, country: String): String = Texts.say(
        when (row) {
            ScoutCountryRow.TOP -> R.string.scout_country_top
            ScoutCountryRow.CINEMA -> R.string.scout_country_cinemas
            ScoutCountryRow.MADE -> R.string.scout_country_made
        }, country(country)
    )

    fun countryWhy(row: ScoutCountryRow, title: ScoutCountryTitle, country: String): String = when (row) {
        ScoutCountryRow.TOP -> Texts.say(R.string.scout_country_why_top, title.rank ?: 1, country(country))
        ScoutCountryRow.CINEMA -> date(title.opened, "long")?.let { Texts.say(R.string.scout_country_why_cinema, country(country), it) } ?: countryRow(row, country)
        ScoutCountryRow.MADE -> Texts.say(if (title.pick.tv) R.string.scout_country_why_made_series else R.string.scout_country_why_made_film, country(country))
    }

    fun countryLine(row: ScoutCountryRow, title: ScoutCountryTitle): String =
        (if (row == ScoutCountryRow.CINEMA) date(title.opened, "short")?.let { Texts.say(R.string.scout_country_since, it) } else null)
            ?: listOfNotNull(genre(title.pick.tv), title.pick.released?.take(4)).joinToString(" • ")

    fun readyWhy(mix: ScoutReadyMix): String {
        val decade = mix.recipe?.decade?.takeIf { it != ScoutMixDecade.ANY && mix.tab == ScoutReadyTab.DECADES } ?: return Texts.say(mix.whyRes)
        return Texts.say(mix.whyRes, decade.from ?: 0, decade.to ?: LocalDate.now().year)
    }

    fun readyLine(tile: ScoutReadyTileState): String {
        val occasion = tile.mix.occasion ?: return if (tile.names.isEmpty()) "" else Texts.say(R.string.scout_premix_and_more, list(tile.names.take(2)))
        val today = LocalDate.now()
        return if (occasion.inSeason(today)) Texts.say(R.string.scout_premix_in_season) else Texts.say(R.string.scout_premix_best_in, month(occasion.nextStart(today)))
    }

    fun name(provider: AskProvider): String = when (provider) {
        AskProvider.OPENROUTER -> "OpenRouter"
        AskProvider.GEMINI -> "Gemini"
        AskProvider.GROQ -> "Groq"
        AskProvider.CHATGPT -> "OpenAI"
        AskProvider.CLAUDE -> "Claude"
    }

    fun line(provider: AskProvider): String = Texts.say(
        when (provider) {
            AskProvider.OPENROUTER -> R.string.scout_ai_openrouter_line
            AskProvider.GEMINI -> R.string.scout_ai_gemini_line
            AskProvider.GROQ -> R.string.scout_ai_groq_line
            AskProvider.CHATGPT -> R.string.scout_ai_chatgpt_line
            AskProvider.CLAUDE -> R.string.scout_ai_claude_line
        }
    )

    fun failure(failure: AskFailure): String = Texts.say(
        when (failure) {
            AskFailure.NO_KEY -> R.string.scout_question_error_no_key
            AskFailure.BAD_KEY -> R.string.scout_question_error_bad_key
            AskFailure.NO_CREDIT -> R.string.scout_question_error_no_credit
            AskFailure.RATE_LIMITED -> R.string.scout_question_error_rate
            AskFailure.MODEL_GONE -> R.string.scout_question_error_model
            AskFailure.REGION -> R.string.scout_question_error_region
            AskFailure.DECLINED -> R.string.scout_question_error_declined
            AskFailure.CUT_OFF -> R.string.scout_question_error_cut
            AskFailure.BUSY -> R.string.scout_question_error_busy
            AskFailure.NETWORK -> R.string.scout_question_error_network
            AskFailure.BAD_ANSWER -> R.string.scout_question_error_answer
            AskFailure.NOTHING_FOUND -> R.string.scout_question_error_nothing
            AskFailure.REJECTED -> R.string.scout_question_error_rejected
            AskFailure.NOT_FOR_KIDS -> R.string.scout_question_error_kids
            AskFailure.DAILY_LIMIT -> R.string.scout_question_error_daily_limit
        }
    )
}
