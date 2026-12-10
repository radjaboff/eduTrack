package com.edutrack.auth.security;

import com.edutrack.user.domain.User;
import com.edutrack.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Login paytida Spring Security foydalanuvchini telefon bo'yicha shu servis orqali topadi. */
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    /** Foydalanuvchilarni bazadan olish uchun */
    private final UserRepository userRepository;

    /** Telefon bo'yicha foydalanuvchini topib, AuthPrincipal qaytaradi */
    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String phone) throws UsernameNotFoundException {
        User user = userRepository.findByPhoneAndDeletedFalse(phone)
                .orElseThrow(() -> new UsernameNotFoundException("Foydalanuvchi topilmadi"));
        return AuthPrincipal.fromUser(user);
    }
}