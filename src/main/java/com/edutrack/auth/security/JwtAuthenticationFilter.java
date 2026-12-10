package com.edutrack.auth.security;

import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.tenant.TenantContext;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Har so'rovda "Authorization: Bearer ..." sarlavhasini tekshiradi va foydalanuvchini tizimga kiritadi.
 * Diqqat: @Component emas, SecurityConfig ichida qo'lda yaratiladi (ikki marta ro'yxatdan o'tmasligi uchun).
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    /** Sarlavhadagi token oldidagi prefiks */
    private static final String BEARER_PREFIX = "Bearer ";

    /** Tokenni tekshiruvchi servis */
    private final JwtService jwtService;

    /** Servisni qabul qiladi */
    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    /** Tokenni o'qib, to'g'ri bo'lsa SecurityContext va TenantContext'ni to'ldiradi */
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        try {
            String header = request.getHeader(HttpHeaders.AUTHORIZATION);
            if (header != null && header.startsWith(BEARER_PREFIX)) {
                authenticate(header.substring(BEARER_PREFIX.length()), request);
            }
            filterChain.doFilter(request, response);
        } finally {
            // Oqim qayta ishlatilganda boshqa markaz ma'lumoti qolib ketmasligi uchun tozalaymiz
            TenantContext.clear();
        }
    }

    /** Tokenni tekshiradi; xato bo'lsa autentifikatsiya o'rnatilmaydi, sabab so'rov atributiga yoziladi */
    private void authenticate(String token, HttpServletRequest request) {
        try {
            Claims claims = jwtService.parse(token);
            AuthPrincipal principal = jwtService.toPrincipal(claims);
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                    principal, null, principal.getAuthorities());
            SecurityContextHolder.getContext().setAuthentication(authentication);
            TenantContext.setCenterId(principal.getCenterId());
        } catch (ExpiredJwtException e) {
            request.setAttribute(RestAuthenticationEntryPoint.AUTH_ERROR_ATTRIBUTE, ErrorCode.TOKEN_EXPIRED);
        } catch (JwtException | IllegalArgumentException e) {
            request.setAttribute(RestAuthenticationEntryPoint.AUTH_ERROR_ATTRIBUTE, ErrorCode.UNAUTHORIZED);
        }
    }
}