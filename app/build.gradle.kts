plugins {
    id("com.android.application")
}

// GitHub Actions передаёт номер сборки: у каждой новой сборки versionCode больше,
// поэтому она ставится поверх предыдущей.
val ciBuildNumber = System.getenv("CI_BUILD_NUMBER")?.toIntOrNull()

// Ключ подписи приходит из секрета репозитория SIGNING_KEY (см. .github/workflows/build.yml).
// Без него release-сборка получится неподписанной.
val signingKeystore = System.getenv("SIGNING_KEYSTORE")
val signingPassword = System.getenv("SIGNING_PASSWORD")

android {
    namespace = "ru.poymay.spy"
    compileSdk = 36

    defaultConfig {
        applicationId = "ru.poymay.spy"
        minSdk = 24
        // Android 16. С 31 августа 2026 года Google Play требует не ниже этой версии,
        // и с более старой проверка Android Studio может остановить сборку подписанного APK.
        targetSdk = 36
        versionCode = ciBuildNumber ?: 1
        versionName = if (ciBuildNumber != null) "1.0.$ciBuildNumber" else "1.0"
    }

    signingConfigs {
        if (signingKeystore != null) {
            create("release") {
                storeFile = file(signingKeystore)
                storePassword = signingPassword
                keyAlias = "poymay"
                keyPassword = signingPassword
            }
        }
    }

    buildTypes {
        getByName("release") {
            if (signingKeystore != null) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}
