package com.BCSTech.SmartBill.common.security;

import com.BCSTech.SmartBill.user.model.User;
import com.BCSTech.SmartBill.user.repository.UserRepository;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    // Spring Security calls this with the userId (stored as JWT subject)
    @Override
    public UserDetails loadUserByUsername(String userId) throws UsernameNotFoundException {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + userId));

        return new SmartBillUserDetails(
                user.getId(),
                user.getCompanyId(),
                user.getPasswordHash() != null ? user.getPasswordHash() : "",
                user.isActive(),
                List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))
        );
    }

    @Getter
    public static class SmartBillUserDetails extends org.springframework.security.core.userdetails.User {
        private final String companyId;

        public SmartBillUserDetails(
                String username,
                String companyId,
                String password,
                boolean active,
                Collection<? extends GrantedAuthority> authorities) {
            super(username, password, active, true, true, active, authorities);
            this.companyId = companyId;
        }
    }
}