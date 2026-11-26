package com.idse.beta.config;

import static org.springframework.security.config.Customizer.withDefaults;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.www.BasicAuthenticationFilter;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;

/**
 * TDR-003: own accounts, login kept in a server-side session (cookie), CSRF protection on,
 * passwords hashed with BCrypt. The SPA handles the login screen, so the API answers 401
 * instead of redirecting.
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http, SecurityContextRepository contexts,
            @Value("${server.servlet.session.cookie.secure:false}") boolean cookieSecure) throws Exception {
        http
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfCookies(cookieSecure))
                        .csrfTokenRequestHandler(new SpaCsrf.RequestHandler()))
                .addFilterAfter(new SpaCsrf.CookieFilter(), BasicAuthenticationFilter.class)
                .cors(withDefaults())
                .securityContext(context -> context.securityContextRepository(contexts))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**", "/api/hello", "/api/topics").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/shared/**").permitAll() // Share Skill Card: read-only, by token
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().permitAll())
                .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable); // POST /api/auth/logout does it
        return http.build();
    }

    /** The CSRF cookie is readable by the app (HttpOnly off) and carries the Secure flag when the site uses HTTPS. */
    private CookieCsrfTokenRepository csrfCookies(boolean cookieSecure) {
        CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        repository.setCookieCustomizer(cookie -> cookie.secure(cookieSecure));
        return repository;
    }

    /** Where the login is kept between requests: the HTTP session. */
    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager authenticationManager(UserDetailsService users, PasswordEncoder passwords) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(passwords);
        provider.setUserDetailsService(users);
        return new ProviderManager(provider);
    }
}
