package com.nuvio.tv.core.server

import jvm.*

enum class SetupAnswer {
    SAVED,

    /** The key works, but the service says that the account is a free one. */
    SAVED_NO_PAID_PLAN,
    REFUSED,
    UNREACHABLE,
    WRONG_SHAPE,
    NOT_A_LINK,
    NOT_AN_ADDON,
    NOT_SPORTS,
    TORRENT,
    PLAYING,
    ASK_ON_TV,
    ADDED,
    NOT_ADDED,
    CHECK_TV,
    PIN_REMOVED,
    NOT_THE_KEY,
    NOT_A_BACKUP
}
