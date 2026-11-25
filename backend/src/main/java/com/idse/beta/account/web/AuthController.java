package com.idse.beta.account.web;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.idse.beta.account.service.AccountException;
import com.idse.beta.account.service.AccountService;
import com.idse.beta.account.service.AccountService.AccountView;
import com.idse.beta.config.AuthenticatedUser;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/** Registration, login and logout (TDR-003), and the Goal (PDR-003). */
@RestController
public class AuthController {

    record RegisterRequest(String username, String password, String github) {
    }

    record LoginRequest(String username, String password) {
    }

    record GoalRequest(String role, String level) {
    }

    record DeleteRequest(String password) {
    }

    private final AccountService accounts;
    private final AuthenticationManager authentication;
    private final SecurityContextRepository contexts;

    public AuthController(AccountService accounts, AuthenticationManager authentication, SecurityContextRepository contexts) {
        this.accounts = accounts;
        this.authentication = authentication;
        this.contexts = contexts;
    }

    /** Sets the XSRF-TOKEN cookie, so the app can send its first POST. */
    @GetMapping("/api/auth/csrf")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void csrf() {
        // the CSRF filter writes the cookie
    }

    @PostMapping("/api/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountView register(@RequestBody RegisterRequest body, HttpServletRequest req, HttpServletResponse res) {
        accounts.register(body.username(), body.password(), body.github());
        return logIn(body.username(), body.password(), req, res);
    }

    @PostMapping("/api/auth/login")
    public AccountView login(@RequestBody LoginRequest body, HttpServletRequest req, HttpServletResponse res) {
        return logIn(body.username(), body.password(), req, res);
    }

    @PostMapping("/api/auth/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest req) {
        HttpSession session = req.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }

    /** The logged-in account, or 401. The app calls this on start. */
    @GetMapping("/api/auth/me")
    public ResponseEntity<AccountView> me(@AuthenticationPrincipal AuthenticatedUser user) {
        return user == null ? ResponseEntity.status(HttpStatus.UNAUTHORIZED).build() : ResponseEntity.ok(accounts.account(user.id()));
    }

    @PutMapping("/api/account/goal")
    public AccountView setGoal(@AuthenticationPrincipal AuthenticatedUser user, @RequestBody GoalRequest body) {
        return accounts.setGoal(user.id(), body.role(), body.level());
    }

    /** Deletes the account and all its data, then logs out. Needs the password. */
    @PostMapping("/api/account/delete")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAccount(@AuthenticationPrincipal AuthenticatedUser user, @RequestBody DeleteRequest body, HttpServletRequest req) {
        accounts.deleteAccount(user.id(), body.password());
        logout(req);
    }

    private AccountView logIn(String username, String password, HttpServletRequest req, HttpServletResponse res) {
        Authentication auth = authentication.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(username, password));
        // New session id after login, against session fixation.
        if (req.getSession(false) != null) {
            req.changeSessionId();
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, req, res);
        return accounts.account(((AuthenticatedUser) auth.getPrincipal()).id());
    }

    @ExceptionHandler(AccountException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> badRequest(AccountException e) {
        return Map.of("error", e.getMessage());
    }

    /** Same message for unknown user and wrong password, so usernames cannot be probed. */
    @ExceptionHandler(AuthenticationException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public Map<String, String> unauthorized(AuthenticationException e) {
        return Map.of("error", "Wrong username or password.");
    }
}
