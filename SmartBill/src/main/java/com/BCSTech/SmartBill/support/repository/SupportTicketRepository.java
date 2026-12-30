package com.BCSTech.SmartBill.support.repository;

import com.BCSTech.SmartBill.support.model.SupportTicket;
import com.BCSTech.SmartBill.support.model.SupportTicket.TicketStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface SupportTicketRepository extends MongoRepository<SupportTicket, String> {

    Page<SupportTicket> findByCompanyIdOrderByUpdatedAtDesc(String companyId, Pageable pageable);

    Page<SupportTicket> findAllByOrderByUpdatedAtDesc(Pageable pageable);

    Page<SupportTicket> findByStatusOrderByUpdatedAtDesc(TicketStatus status, Pageable pageable);

    long countByStatus(TicketStatus status);
}
