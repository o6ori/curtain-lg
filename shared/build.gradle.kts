plugins {
    kotlin("multiplatform") version "2.3.0"
    kotlin("plugin.serialization") version "2.3.0"
}

repositories { mavenCentral() }

kotlin {
    js {
        outputModuleName = "curtain"
        useEsModules()
        nodejs()
        binaries.library()
        compilerOptions { target = "es5"; freeCompilerArgs.add("-Xsuppress-warning=NOTHING_TO_INLINE") }
    }
    compilerOptions {
        optIn.addAll("kotlin.js.ExperimentalJsExport", "kotlinx.coroutines.ExperimentalCoroutinesApi", "kotlinx.serialization.InternalSerializationApi", "kotlinx.serialization.ExperimentalSerializationApi")
        suppressWarnings = true
    }
    sourceSets {
        // The Fire TV app's own tests of the shared files (tests.txt), run against what LG gets.
        jsTest {
            kotlin.setSrcDirs(listOf("src/androidTest", "src/testCompat"))
            dependencies {
                implementation(kotlin("test"))
                implementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.10.2")
            }
        }
        jsMain {
            // android: copied from the Fire TV app by sync.mjs, never edited here. compat: what Android and its libraries
            // gave that code. lg: this app's own parts.
            kotlin.setSrcDirs(listOf("src/android", "src/generated", "src/compat", "src/lg"))
            dependencies {
                implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.10.2")
                implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.0")
            }
        }
    }
}
