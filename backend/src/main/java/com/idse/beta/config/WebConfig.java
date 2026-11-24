package com.idse.beta.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Central place for web settings, e.g. which frontend origins may call the API. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    // Development only: the Vite dev server runs on localhost, on 5173 or the next free port.
    // In Docker the frontend and the API share one origin, so CORS is not used there.
    private static final String LOCAL_DEV_ORIGINS = "http://localhost:[*]";

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // The default is only GET, HEAD and POST; the Goal is saved with PUT.
        registry.addMapping("/api/**")
                .allowedOriginPatterns(LOCAL_DEV_ORIGINS)
                .allowedMethods("GET", "POST", "PUT", "DELETE");
    }
}
