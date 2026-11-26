package com.idse.beta.config;

import java.time.Clock;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/** Shared clock (replaceable in tests) and @Async support for the evaluator. */
@Configuration
@EnableAsync
public class TimeAndAsyncConfig {

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
