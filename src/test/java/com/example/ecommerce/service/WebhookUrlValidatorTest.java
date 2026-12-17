package com.example.ecommerce.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class WebhookUrlValidatorTest {

    private final WebhookUrlValidator validator = new WebhookUrlValidator(false);

    @ParameterizedTest
    @ValueSource(strings = {
            "ftp://example.com/hook", "javascript:alert(1)", "file:///etc/passwd",
            "example.com/hook", "http://", "http://user:pw@8.8.8.8/", "not a url"
    })
    void rejectsAnythingThatIsNotAnHttpUrl(String url) {
        assertThatIllegalArgumentException().isThrownBy(() -> validator.validate(url));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "http://127.0.0.1:8080/internal", "http://10.0.0.5/", "http://192.168.1.1/",
            "http://169.254.169.254/latest/meta-data", "http://[::1]/", "http://[fd00::1]/"
    })
    void rejectsPrivateTargets(String url) {
        assertThatIllegalArgumentException().isThrownBy(() -> validator.validate(url));
    }

    @Test
    void acceptsPublicHosts() {
        assertThat(validator.validate("https://8.8.8.8/hook?a=1")).hasToString("https://8.8.8.8/hook?a=1");
    }

    @Test
    void privateTargetsCanBeAllowedForLocalTesting() {
        assertThat(new WebhookUrlValidator(true).validate("http://127.0.0.1:9999/")).isNotNull();
    }
}
