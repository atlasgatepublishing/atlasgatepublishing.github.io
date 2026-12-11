/* Atlas Gate Publishing: PAC decisions library, version two, December 10, 2026.
   The verified Public Access Counselor decisions the Request for Review
   builder (assets/request-builder.js) can cite. This file is data only.
   The builder loads it from this repository at run time; there is no
   external service and no separate lookup. Updating the library is a
   commit to this repository.

   Every entry is a decision whose text, or a full verified digest of its
   text, was read in our files before the entry was written. Sources: the
   PAC binding opinion library project files (the topic digests and the
   catalog in the FOIA library, built from reading all 233 binding
   opinions, 2010 to 2026); Public Access Opinion 19-005 and the
   determination in 2022 PAC 69962, each read in full from the captured
   opinion documents; and, for the expansion entries added in version
   two, the topic digests in the FOIA library's binding opinion folder
   (each digest built from reading the opinions it covers) and the
   opinion PDFs themselves, read in full for the entries drafted from
   the catalog. No decision is entered here from memory, and no entry
   states a holding broader than the decision states.

   Entry fields: id (the citation the letter uses), kind, year, cite,
   keys (what: the builder outcomes the decision matches; exemption: a
   fragment matched against the exemption text the user enters;
   topics: admin, factual, names, segregability; records: an optional
   gate, a list of record kinds separated by |, present when the
   decision's holding is about a specific kind of record, so the
   entry is offered only when the request names that kind), holding
   (the decision in plain words), proposition (what it supports in a
   letter), and letterText (the sentence the builder slots into a
   generated letter).

   An entry may also carry side: 'agency'. Those entries record what the
   Counselor has held for a public body on facts like the reader's. The
   builder never cites an agency side entry in a letter and never slots
   its text as support; when a reader's facts match one, the builder
   shows the entry's warningText on screen instead, so the reader files
   with open eyes. Agency side entries carry warningText in place of a
   citable letterText. 
   Merge of December 10, 2026: the scan lane entries (opinions whose
   PDFs are scanned images, read from rendered pages), the Duty to
   Respond line entries (each read in full from its opinion), and the
   FOIA defense entries (agency side, warningText only) were added,
   each verified against its opinion PDF. The three Open Meetings Act
   defense opinions stay in the separate defense file for the OMA
   track and are not duplicated here.
*/
(function () {
  var DECISIONS = [
    {
      id: '10-001', kind: 'binding opinion', year: 2010,
      cite: 'Binding Opinion 10-001 (2010)',
      keys: { what: ['denied'] },
      holding: 'A village violated Section 3(b) by refusing to provide copies of public records on request. Section 3(b) requires a public body to provide a copy of a public record required to be disclosed, and does not give the body the option to offer inspection only when copies are requested.',
      proposition: 'When copies are requested, the body must furnish copies; inspection only is not a lawful substitute.',
      letterText: 'In Binding Opinion 10-001 (2010), the Counselor held that a village violated Section 3(b) by refusing to provide copies of public records on request, because Section 3(b) requires a public body to provide a copy of a public record required to be disclosed and does not allow it to offer inspection only when copies are requested.'
    },
    {
      id: '10-002', kind: 'binding opinion', year: 2010,
      cite: 'Binding Opinion 10-002 (2010)',
      keys: { what: ['fee'] },
      holding: 'A city violated Section 6 by charging a copying fee that included duplicate records made for the city own use. The fee may cover only a single copy of each record, and any amount charged for the city copies had to be refunded if it had been paid.',
      proposition: 'A requester cannot be charged for copies the body made for itself.',
      letterText: 'In Binding Opinion 10-002 (2010), the Counselor held that a city violated Section 6 of FOIA by charging a copying fee that included duplicate records made for the city own use, and that the fee could cover only a single copy of each record.'
    },
    {
      id: '10-003', kind: 'binding opinion', year: 2010,
      cite: 'Binding Opinion 10-003 (2010)',
      keys: { what: ['denied'], exemption: '(c)' },
      holding: 'Cook County violated FOIA by denying two newspapers the Cook County Medical Examiner records of two death investigations, including the autopsy reports, the accompanying case documents, and the photographs of physical evidence, under Section 7(1)(c). The County failed to demonstrate by clear and convincing evidence that those records are highly personal or that their disclosure would be objectionable to a reasonable person; the records document death investigations the Medical Examiner was required by law to conduct, and the public right to a full and complete account of those investigations outweighed the surviving family members privacy interests. The County did sustain its burden as to the post-mortem photographs of the decedents bodies: those photographs are graphic by nature, and their disclosure would constitute a clearly unwarranted invasion of the surviving family members personal privacy, so they were properly withheld under Section 7(1)(c).',
      proposition: 'Autopsy reports and the documents of a medical examiner death investigation are not exempt under Section 7(1)(c) merely because the family objects; the body must prove the records themselves are highly personal, and only the post-mortem photographs of the body met that test.',
      letterText: 'In Binding Opinion 10-003 (2010), the Counselor held that Cook County improperly denied requests for medical examiner autopsy reports, the accompanying death investigation documents, and photographs of physical evidence under Section 7(1)(c), because the County did not demonstrate by clear and convincing evidence that those records are highly personal and the public interest in the investigations the Medical Examiner was required to conduct outweighed the surviving family members privacy interests; the post-mortem photographs of the decedents bodies were properly withheld under Section 7(1)(c).'
    },
    {
      id: '10-004', kind: 'binding opinion', year: 2010,
      cite: 'Binding Opinion 10-004 (2010)',
      keys: { what: ['denied'] },
      holding: 'A village violated FOIA by improperly denying a request for a settlement agreement.',
      proposition: 'Settlement agreements are public records subject to disclosure.',
      letterText: 'In Binding Opinion 10-004 (2010), the Counselor held that a village violated FOIA by denying a request for a settlement agreement.'
    },
    {
      id: '11-001', kind: 'binding opinion', year: 2011,
      cite: 'Binding Opinion 11-001 (2011)',
      keys: { exemption: '(a)' },
      holding: 'Neither the Criminal Identification Act nor the Illinois Uniform Conviction Information Act prohibits the release of arrest records, and Section 2.15 requires disclosure of arrest reports.',
      proposition: 'A statute prohibits disclosure for Section 7(1)(a) purposes only when it actually does; arrest records are not prohibited.',
      letterText: 'In Binding Opinion 11-001 (2011), the Counselor held that neither the Criminal Identification Act nor the Illinois Uniform Conviction Information Act prohibits the release of arrest records, and that Section 2.15 requires disclosure of arrest reports.'
    },
    {
      id: '11-002', kind: 'binding opinion', year: 2011,
      cite: 'Binding Opinion 11-002 (2011)',
      keys: { exemption: '(v)', topics: ['admin'] },
      holding: 'The number of police officers assigned to districts is subject to disclosure.',
      proposition: 'Basic staffing counts are not security information.',
      letterText: 'In Binding Opinion 11-002 (2011), the Counselor held that the number of police officers assigned to districts is subject to disclosure.'
    },
    {
      id: '11-003', kind: 'binding opinion', year: 2011,
      cite: 'Binding Opinion 11-003 (2011)',
      keys: { what: ['burdensome'] },
      holding: 'A subsequent request cannot be deemed unduly burdensome unless the public body has either previously disclosed the requested records or properly denied the request.',
      proposition: 'A repeat request burden label requires a prior disclosure or a proper prior denial.',
      letterText: 'In Binding Opinion 11-003 (2011), the Counselor held that a subsequent request cannot be deemed unduly burdensome unless the public body has either previously disclosed the requested records or properly denied the request.'
    },
    {
      id: '11-004', kind: 'binding opinion', year: 2011,
      cite: 'Binding Opinion 11-004 (2011)',
      keys: { exemption: '(s)' },
      holding: 'Section 7(1)(s) does not exempt the amount of funds expended to settle a claim.',
      proposition: 'What a settlement cost the public is not exempt settlement information.',
      letterText: 'In Binding Opinion 11-004 (2011), the Counselor held that Section 7(1)(s) does not exempt the amount of funds expended to settle a claim.'
    },
    {
      id: '11-005', kind: 'binding opinion', year: 2011,
      cite: 'Binding Opinion 11-005 (2011)',
      keys: { what: ['denied'], exemption: '(s)' },
      holding: 'The Department of Central Management Services violated FOIA by withholding nerve conduction velocity test results obtained in connection with State employees workers compensation claims under Section 7(1)(s). Section 7(1)(s) does not exempt information relating to individual claims or losses; it exempts only proprietary claims management, loss management, and risk management information, such as the policies, procedures, and practices a risk management association or self-insurance pool adopts to manage its claims, loss, and risk exposure. The de-identified test results are not such information, and CMS did not meet its burden of demonstrating the exemption applied.',
      proposition: 'Section 7(1)(s) protects only proprietary risk management policies and practices, not records of individual claims.',
      letterText: 'In Binding Opinion 11-005 (2011), the Counselor held that the Department of Central Management Services improperly withheld test results from individual workers compensation claims under Section 7(1)(s), because that exemption reaches only proprietary claims management, loss management, and risk management information and does not exempt information relating to individual claims or losses.'
    },
    {
      id: '11-006', kind: 'binding opinion', year: 2011,
      cite: 'Binding Opinion 11-006 (2011)',
      keys: { what: ['denied'] },
      holding: 'Electronic records relating to the transaction of public business are public records subject to disclosure under Section 2(c), even when they are generated on public officials private equipment or maintained on personal electronic accounts.',
      proposition: 'Where a record is kept does not control; a communication about public business on a private device or personal account is still a public record.',
      letterText: 'In Binding Opinion 11-006 (2011), the Counselor held that electronic records relating to the transaction of public business are public records under Section 2(c) notwithstanding that they are generated on public officials private equipment or maintained on personal electronic accounts.'
    },
    {
      id: '11-007', kind: 'binding opinion', year: 2011,
      cite: 'Binding Opinion 11-007 (2011)',
      keys: { what: ['denied'] },
      holding: 'A public body offer to allow inspection of public records, in response to a request for copies, violates Section 3(b).',
      proposition: 'Inspection is not a substitute for the copies a requester asked for.',
      letterText: 'In Binding Opinion 11-007 (2011), the Counselor held that a public body offer to allow inspection of public records, in response to a request for copies, violates Section 3(b) of FOIA.'
    },
    {
      id: '12-001', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-001 (2012)',
      keys: { what: ['recurrent'] },
      holding: 'A village improperly classified two requesters as recurrent requesters. Their requests met no threshold in Section 2(g), and the body could not treat two people as one requester to build a count.',
      proposition: 'The recurrent requester thresholds in Section 2(g) are enforced as written, count and all.',
      letterText: 'In Binding Opinion 12-001 (2012), the Counselor held that a village improperly classified two requesters as recurrent requesters: their requests did not meet any threshold in Section 2(g), and the body could not treat two people as one requester to build a count.'
    },
    {
      id: '12-002', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-002 (2012)',
      keys: { what: ['silence'] },
      holding: 'Under Section 3(d), public bodies must respond to a request for records within five business days after receipt of the request.',
      proposition: 'The five business day clock in Section 3(d).',
      letterText: 'In Binding Opinion 12-002 (2012), the Counselor stated the rule of Section 3(d): a public body must respond to a request within five business days after receiving it.'
    },
    {
      id: '12-003', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-003 (2012)',
      keys: { exemption: '(a)' },
      holding: 'FERPA does not prohibit the release of university directory information.',
      proposition: 'A federal privacy statute bars disclosure under Section 7(1)(a) only where it actually applies.',
      letterText: 'In Binding Opinion 12-003 (2012), the Counselor held that FERPA does not prohibit the release of university directory information.'
    },
    {
      id: '12-004', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-004 (2012)',
      keys: { what: ['silence'] },
      holding: 'A request for records may properly be submitted to a public body by personal delivery, and the response clock runs from receipt of the request.',
      proposition: 'Receipt starts the clock, including receipt by hand delivery.',
      letterText: 'In Binding Opinion 12-004 (2012), the Counselor held that a request for records may properly be submitted to a public body by personal delivery.'
    },
    {
      id: '12-005', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-005 (2012)',
      keys: { what: ['denied'], exemption: '(m)', topics: ['segregability'] },
      holding: 'A school district violated Section 7(1) by withholding its attorneys legal invoices in their entirety under Section 7(1)(m). Only information that would reveal the substance of confidential attorney-client communications may be redacted; a general description of the nature of the services the billing attorney performed, the attorneys\' initials, the time spent on the tasks described, and the rate and dollar amounts charged do not disclose privileged information and may not be withheld, and Section 7(1) requires the body to make the remaining non-exempt information in a record available.',
      proposition: 'Legal invoices are not exempt in their entirety under Section 7(1)(m); billing descriptions, time, rates, and amounts must be produced with only the privileged substance redacted.',
      letterText: 'In Binding Opinion 12-005 (2012), the Counselor held that a school district improperly withheld legal invoices in their entirety under Section 7(1)(m), because general descriptions of the services performed, the attorneys\' initials, the time spent, and the rates and amounts charged are not privileged and must be disclosed, subject only to redaction of information that would reveal the substance of confidential attorney-client communications.'
    },
    {
      id: '12-006', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-006 (2012)',
      keys: { what: ['denied'], exemption: '(c)' },
      holding: 'A village police department violated Section 3 by withholding police reports concerning an incident involving a public official in their entirety under Section 7(1)(c). The subject of the reports was, as a matter of law, arrested in connection with the incident, and an arrestee\'s right to privacy is significantly diminished; given the strong public interest in arrests reflected in Section 2.15(a), the public interest in disclosure significantly outweighed the subject\'s right to privacy, so disclosure of the reports would not constitute an unwarranted invasion of personal privacy, subject only to redaction of private information under Section 7(1)(b).',
      proposition: 'Police reports about a person who was arrested are not exempt under Section 7(1)(c); an arrestee\'s privacy interest is diminished and the public interest in arrest records prevails.',
      letterText: 'In Binding Opinion 12-006 (2012), the Counselor held that a police department improperly withheld police reports in their entirety under Section 7(1)(c), because the subject was arrested in connection with the incident, an arrestee\'s right to privacy is significantly diminished, and the public interest in disclosure significantly outweighed that right.'
    },
    {
      id: '12-007', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-007 (2012)',
      keys: { what: ['silence'] },
      holding: 'A department violated FOIA by failing to respond to a request within five business days, by refusing to provide records requested by the Public Access Counselor for review under Section 9.5(c), and by failing to demonstrate by clear and convincing evidence that the records were exempt under Sections 7(1)(a), 7(1)(c), or 7(1)(f).',
      proposition: 'A body must cooperate with the Public Access Counselor review, including furnishing the records requested for that review, and a refusal leaves its exemption claims unproved.',
      letterText: 'In Binding Opinion 12-007 (2012), the Counselor held that a department violated FOIA by failing to respond to a request within five business days and by refusing to provide records requested by the Public Access Counselor under Section 9.5(c), and that it failed to demonstrate by clear and convincing evidence that the records were exempt under Sections 7(1)(a), 7(1)(c), or 7(1)(f).'
    },
    {
      id: '12-009', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-009 (2012)',
      keys: { topics: ['segregability'] },
      holding: 'A public body must disclose all nonexempt portions of requested records, even when another portion of a record is exempt.',
      proposition: 'Exempt portions do not carry the rest of the record with them.',
      letterText: 'In Binding Opinion 12-009 (2012), the Counselor held that a public body must disclose all nonexempt portions of requested records.'
    },
    {
      id: '12-012', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-012 (2012)',
      keys: { exemption: '(a)' },
      holding: 'The Juvenile Court Act does not prohibit disclosure of investigatory records relating to the death of a minor.',
      proposition: 'The Juvenile Court Act is not a blanket bar under Section 7(1)(a).',
      letterText: 'In Binding Opinion 12-012 (2012), the Counselor held that the Juvenile Court Act does not prohibit disclosure of investigatory records relating to the death of a minor.'
    },
    {
      id: '12-014', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-014 (2012)',
      keys: { what: ['denied'], exemption: '7.5(r)' },
      holding: 'A school district violated FOIA by denying a request for de-identified student test score data under Section 7.5(r). Section 7.5(r) and the Illinois School Student Records Act exempt only information that is identifiable to individual students, and the district did not demonstrate by clear and convincing evidence that test scores with identifying information removed are exempt. The district also waived any claim that the request was unduly burdensome under Section 3(g) by failing to timely assert it and failing to give the requester an opportunity to narrow the request.',
      proposition: 'Student record exemptions reach only information identifiable to an individual student; de-identified data must be disclosed.',
      letterText: 'In Binding Opinion 12-014 (2012), the Counselor held that a school district improperly denied a request for de-identified student test scores under Section 7.5(r), because that exemption and the Illinois School Student Records Act protect only information identifiable to individual students, and the district did not prove by clear and convincing evidence that de-identified scores are exempt.'
    },
    {
      id: '12-015', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-015 (2012)',
      keys: { what: ['denied'] },
      holding: 'The Judicial Inquiry Board is not a public body subject to FOIA. The Board was created under the judicial article of the Illinois Constitution as the investigatory arm of a disciplinary system solely involving State judges, so it is an entity of the judicial branch, and the definition of public body in Section 2(a) does not include agencies of the judicial branch. The Board was therefore not obligated to comply with a FOIA request.',
      proposition: 'FOIA does not reach the Judicial Inquiry Board, an entity of the judicial branch outside the Section 2(a) definition of public body.',
      warningText: 'Warning: in Binding Opinion 12-015 (2012), the Counselor held that the Judicial Inquiry Board is not a public body to which FOIA applies, because it is an entity of the judicial branch and the definition of public body in Section 2(a) does not include agencies of the judicial branch, so the Board was not obligated to comply with a FOIA request.',
      side: 'agency'
    },
    {
      id: '13-001', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-001 (2013)',
      keys: { what: ['silence'] },
      holding: 'Chicago Public Schools never responded to a December 19, 2012 request for its emergency management plans: it did not comply, extend the time for response, or deny the request within five business days, and it also failed to answer the Public Access Bureau inquiry about its handling of the request. The failure to respond was a denial that did not meet Section 9(a), so the body violated Sections 3(d) and 9(a).',
      proposition: 'Total silence, to the requester and to the Counselor alike, is a denial that violates Sections 3(d) and 9(a).',
      letterText: 'In Binding Opinion 13-001 (2013), the Counselor held that Chicago Public Schools violated Sections 3(d) and 9(a) by never responding to a FOIA request, because a failure to respond is a denial and a denial by silence does not satisfy the written notice requirements of Section 9(a).'
    },
    {
      id: '13-004', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-004 (2013)',
      keys: { what: ['silence'] },
      holding: 'The Village of Caseyville never responded at all to a January 15, 2013 request for Village Hall surveillance video and other records, and it also ignored repeated Public Access Bureau inquiries about the request. Because a failure to respond is a denial under Section 3(d) that carries none of the written notice Section 9(a) requires, the Village violated both Sections 3(d) and 9(a), and it was precluded from treating the request as unduly burdensome or assessing copying fees.',
      proposition: 'Silence is a denial that satisfies nothing: a body that never responds violates both the response duty in Section 3(d) and the written denial requirements of Section 9(a).',
      letterText: 'In Binding Opinion 13-004 (2013), the Counselor held that a village that never responded to a FOIA request, and ignored the Public Access Bureau inquiries that followed, violated Sections 3(d) and 9(a), because a denial by failure to respond does not comply with the written denial requirements of Section 9(a).'
    },
    {
      id: '13-005', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-005 (2013)',
      keys: { what: ['silence'] },
      holding: 'The Village of Cleveland never responded to a January 9, 2013 request for financial records, including its checkbook register and treasurer reports, and it also failed to answer the Public Access Bureau inquiry into its handling of the request. The opinion records conflicting information about who, if anyone, was serving as the Village FOIA officer, and the Village was directed to have designated FOIA officers acting at all times. The failure to respond violated Sections 3(d) and 9(a).',
      proposition: 'A body that answers neither the requester nor the Counselor violates Sections 3(d) and 9(a), and it must have a designated FOIA officer acting at all times.',
      letterText: 'In Binding Opinion 13-005 (2013), the Counselor held that the Village of Cleveland violated Sections 3(d) and 9(a) by failing to respond in any way to a FOIA request within five business days of receiving it.'
    },
    {
      id: '13-009', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-009 (2013)',
      keys: { what: ['silence'] },
      holding: 'Chicago State University only acknowledged receipt, on January 23, 2013, of a January 21, 2013 request for board member and president travel and credit card records, and it never responded to that request or to the amended version the requester submitted on January 30, 2013. The failure was a denial under Section 3(d) that did not comply with Section 9(a), so the University violated both sections; because the amended request superseded the original, the University was directed to answer the amended request.',
      proposition: 'An acknowledgment of receipt is not a response under the Act, and silence after an acknowledgment is a denial that violates Sections 3(d) and 9(a).',
      letterText: 'In Binding Opinion 13-009 (2013), the Counselor held that a university that merely acknowledged receipt of a FOIA request and then never responded to it or to the amended request that superseded it violated Sections 3(d) and 9(a), because an acknowledgment is not a response and a denial by failure to respond does not meet Section 9(a).'
    },
    {
      id: '13-011', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-011 (2013)',
      keys: { what: ['partial'], exemption: '(n)' },
      holding: 'A city improperly withheld investigatory records and traffic citations relating to a traffic accident involving its assistant police chief under Section 7(1)(n). Section 7(1)(n) covers records relating to a public body adjudication of employee grievances or disciplinary cases, and the city investigation did not culminate in an adjudicatory procedure or agency proceeding in which witnesses were called and the employee had a right to call witnesses and make arguments, so the investigatory records were not records of an adjudication. Records that exist independently of an internal investigation, such as law enforcement reports and traffic citations, do not become adjudicatory simply because the body relied on them during its investigation.',
      proposition: 'An internal investigation that never becomes an adjudicatory proceeding is not an adjudication under Section 7(1)(n), and independently existing records do not become exempt by being used in one.',
      letterText: 'In Binding Opinion 13-011 (2013), the Counselor held that a city improperly withheld investigatory records under Section 7(1)(n), because its investigation of an assistant police chief did not culminate in an adjudicatory procedure, and law enforcement reports and traffic citations that exist independently of an investigation do not become adjudicatory records because the body relied on them.'
    },
    {
      id: '13-012', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-012 (2013)',
      keys: { what: ['denied'] },
      holding: 'UNO Charter School Network violated Section 3 by failing to provide responsive records concerning charter school construction. UCSN is the governing body of the UNO charter schools and is subject to FOIA, and because UNO and UCSN had the same board members, used the same recordkeeping system, and had access to the records of the other, they were substantively indistinguishable, so records concerning the charter schools in the possession of UNO were public records in the possession of UCSN. Records concerning the use of public funds to design and build charter schools are public records under Section 2.5, and records in the possession of UNO and of vendors UNO hired are records of UCSN under Section 7(2) because they directly relate to agreements under which UNO performs governmental functions for UCSN.',
      proposition: 'A charter school governing body cannot withhold records held by its management organization or its vendors where the two entities are substantively indistinguishable and the records relate to governmental functions performed for the governing body.',
      letterText: 'In Binding Opinion 13-012 (2013), the Counselor held that a charter school network violated Section 3 by withholding construction records held by its parent management organization and its vendors, because the two entities were substantively indistinguishable and the records, which concerned the use of public funds and governmental functions performed for the network, were public records in the possession of the network under Sections 2.5 and 7(2).'
    },
    {
      id: '13-013', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-013 (2013)',
      keys: { what: ['partial'] },
      holding: 'A body that produces part of a request must furnish the nonexempt records and issue a written denial for the records it does not provide.',
      proposition: 'A partial production without a written denial for the withheld part is unlawful.',
      letterText: 'In Binding Opinion 13-013 (2013), the Counselor held that a body must furnish the nonexempt records and issue a written denial for the records it does not provide.'
    },
    {
      id: '13-015', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-015 (2013)',
      keys: { exemption: '(f)', topics: ['factual'] },
      holding: 'Statistical data is not exempt under Section 7(1)(f).',
      proposition: 'Numbers compiled by a body are factual material, not deliberation.',
      letterText: 'In Binding Opinion 13-015 (2013), the Counselor held that statistical data is not exempt under Section 7(1)(f).'
    },
    {
      id: '13-017', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-017 (2013)',
      keys: { exemption: '(d)(i)' },
      holding: 'Section 7(1)(d)(i) applies only when the recipient of the FOIA request is or will be conducting a law enforcement proceeding related to the subject of the record.',
      proposition: 'Section 7(1)(d)(i) does not reach a body that is not itself conducting the proceeding.',
      letterText: 'In Binding Opinion 13-017 (2013), the Counselor held that Section 7(1)(d)(i) applies only when the recipient of the FOIA request is or will be conducting a law enforcement proceeding related to the subject of the record.'
    },
    {
      id: '13-018', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-018 (2013)',
      keys: { what: ['fee'] },
      holding: 'A public body may not charge a requester for a third party contractor to locate and retrieve records in a request that is not for a commercial purpose.',
      proposition: 'Contractor pass through charges are not lawful fees on a noncommercial request.',
      letterText: 'In Binding Opinion 13-018 (2013), the Counselor held that a public body may not charge a requester for a third party contractor to locate and retrieve records in a request that is not for a commercial purpose.'
    },
    {
      id: '14-002', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-002 (2014)',
      keys: { exemption: '(m)', topics: ['segregability'] },
      holding: 'A public body may not withhold legal invoices in their entirety under Sections 7(1)(m), 7(1)(n), or 7(1)(p).',
      proposition: 'Privilege does not swallow a legal bill whole.',
      letterText: 'In Binding Opinion 14-002 (2014), the Counselor held that a public body may not withhold legal invoices in their entirety under Sections 7(1)(m), 7(1)(n), or 7(1)(p).'
    },
    {
      id: '14-004', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-004 (2014)',
      keys: { what: ['partial'] },
      holding: 'Confidentiality provisions in settlement agreements are inconsistent with Section 2.20 of FOIA and are unenforceable.',
      proposition: 'A body cannot contract away disclosure of a settlement.',
      letterText: 'In Binding Opinion 14-004 (2014), the Counselor held that confidentiality provisions in settlement agreements are inconsistent with Section 2.20 of FOIA and are unenforceable.'
    },
    {
      id: '14-005', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-005 (2014)',
      keys: { exemption: '(g)' },
      holding: 'Records documenting public funds paid to entities under contracts for the performance of a governmental function are subject to disclosure.',
      proposition: 'Payment records for governmental work are the public money trail, not a contractor trade secret.',
      letterText: 'In Binding Opinion 14-005 (2014), the Counselor held that records documenting public funds paid to entities under contracts for the performance of a governmental function are subject to disclosure.'
    },
    {
      id: '14-006', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-006 (2014)',
      keys: { what: ['denied'] },
      holding: 'Chicago State University violated Section 3 by denying a request for records about money collected for the 2013 Homecoming dance on the ground that the records belonged to the Student Government Association, which is not a public body. The records were in the possession and control of the University and pertained to the transaction of public business by the University under Section 2(c), because copies had been provided to the University Director of Student Activities, the dance funds were deposited into an account the University controlled, and whether the Association is a public body is not relevant to that analysis. The University was directed to provide all responsive records, subject only to permissible redactions under Section 7.',
      proposition: 'Records a public body possesses and controls that pertain to its public business are its public records, even if another entity prepared them.',
      letterText: 'In Binding Opinion 14-006 (2014), the Counselor held that Chicago State University violated Section 3 by refusing to provide records in its possession and control about money collected for a Homecoming dance, because the records pertained to the transaction of public business by the University under Section 2(c) even though the Student Government Association prepared them.'
    },
    {
      id: '14-007', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-007 (2014)',
      keys: { what: ['silence'] },
      holding: 'A body that fails to respond within the statutory period may not then treat the request as unduly burdensome.',
      proposition: 'Missing the clock forfeits the unduly burdensome argument.',
      letterText: 'In Binding Opinion 14-007 (2014), the Counselor held that a body that missed its response deadline may not then treat the request as unduly burdensome.'
    },
    {
      id: '14-008', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-008 (2014)',
      keys: { what: ['denied'], exemption: '(b)' },
      holding: 'The Will County Sheriff Office violated FOIA by denying a request for personnel and other photographs of a former auxiliary deputy under Section 7(1)(b), claiming the photographs were private information because they contained biometric identifiers as defined in Section 2(c-5). A biometric identifier is commonly understood to mean the measurement and analysis of a unique physical or behavioral characteristic that identifies a person, and the photographs were all general in nature and did not focus on a unique physical attribute or characteristic of the deputy, so they were not biometric identifiers and were not private information exempt under Section 7(1)(b). The Sheriff Office was directed to disclose the requested photographs.',
      proposition: 'General photographs of a person are not biometric identifiers and are not private information under Section 7(1)(b).',
      letterText: 'In Binding Opinion 14-008 (2014), the Counselor held that the Will County Sheriff Office improperly denied a request for photographs of a former auxiliary deputy under Section 7(1)(b), because the photographs were general in nature, did not focus on a unique physical attribute or characteristic, and so were not biometric identifiers or private information under Section 2(c-5).'
    },
    {
      id: '14-010', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-010 (2014)',
      keys: { what: ['denied'] },
      holding: 'A public body violates FOIA when it fails to conduct a reasonable search for records responsive to a request.',
      proposition: 'The body must actually look for the records before it answers.',
      letterText: 'In Binding Opinion 14-010 (2014), the Counselor held that a public body violated FOIA by failing to conduct a reasonable search for records responsive to a request.'
    },
    {
      id: '14-011', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-011 (2014)',
      keys: { what: ['silence'] },
      holding: 'The City of Harvey acknowledged receipt of four FOIA requests submitted by two Chicago Tribune reporters on June 20 and July 11, 2014, and its FOIA officer twice told the Public Access Bureau by telephone in August 2014 that responses were forthcoming, but the City never complied, extended the time for response, or denied any of the four requests, violating Section 3(d).',
      proposition: 'An acknowledgment of receipt and repeated promises that a response is coming are not a response under Section 3(d).',
      letterText: 'In Binding Opinion 14-011 (2014), the Counselor held that the City of Harvey violated Section 3(d) by acknowledging four FOIA requests and twice promising that responses were forthcoming yet never complying with, extending the time for, or denying any of them.'
    },
    {
      id: '14-013', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-013 (2014)',
      side: 'agency',
      keys: { what: ['denied'], exemption: '(e-5)' },
      holding: 'The Illinois Department of Corrections properly denied an inmate request for copies of IDOC Administrative Directives under Section 7(1)(e-5), which exempts records requested by persons committed to the Department of Corrections if those materials are available in the library of the correctional facility where the inmate is confined. Records are available within the meaning of Section 7(1)(e-5) if the inmate has access to inspect them in the prison library; the Department is not required to allow the inmate to make photocopies of the records, or to furnish copies of them, for the exemption to apply.',
      proposition: 'A requester who is a person committed to the Department of Corrections loses a demand for copies of records that are available for inspection in the library of the facility where the requester is confined, even though the requester cannot photocopy or keep them.',
      warningText: 'Warning: in Binding Opinion 14-013 (2014), the Counselor held that Section 7(1)(e-5) lets the Department of Corrections deny an inmate copies of records available for inspection in the library of the facility where the inmate is confined, and that the Department need not allow photocopies for the records to count as available.'
    },
    {
      id: '14-014', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-014 (2014)',
      keys: { what: ['silence'] },
      holding: 'The City of Harvey violated Section 3(d) by giving no response at all to a July 23, 2014 request for permit, license, and inspection records concerning an entity known as CHANGE. The City FOIA Officer confirmed to the Public Access Bureau by telephone that the City had received the request, and the City still responded neither to the requester nor to the Bureau inquiry about it.',
      proposition: 'A body that admits it received a request and still answers neither the requester nor the Counselor has violated Section 3(d).',
      letterText: 'In Binding Opinion 14-014 (2014), the Counselor held that the City of Harvey violated Section 3(d) by failing to respond to a FOIA request at all, even after its FOIA Officer confirmed receipt of the request to the Public Access Bureau.'
    },
    {
      id: '14-015', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-015 (2014)',
      keys: { exemption: '(a)' },
      holding: 'The Personnel Record Review Act does not prohibit disclosure of a public employee resume and job application, although private information in them may be redacted from an otherwise disclosable record.',
      proposition: 'An employee personnel statute is not a Section 7(1)(a) bar to the application file itself.',
      letterText: 'In Binding Opinion 14-015 (2014), the Counselor held that the Personnel Record Review Act does not prohibit disclosure of a public employee resume and job application.'
    },
    {
      id: '14-016', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-016 (2014)',
      keys: { what: ['denied', 'burdensome'], exemption: '(g)' },
      holding: 'The Metropolitan Pier and Exposition Authority violated FOIA by denying a request for the lease agreements for rental of space at McCormick Place, including the financial terms and square footage data, under Sections 7(1)(g) and 7(1)(i), and by refusing the request as unduly burdensome under Section 3(g). The leases were signed by the Authority agent on the Authority behalf, so their financial terms are not commercial or financial information obtained from a person or business within Section 7(1)(g), and the Authority assertions of competitive harm were generalized and conclusory in any event; the financial terms and square footage data also relate directly to the receipt of public funds and are expressly subject to disclosure under article VIII, section 1(c) of the Illinois Constitution and Section 2.5 of FOIA. Basic lease information such as the rental amounts and the number of square feet leased is not valuable formulae or other technical material within Section 7(1)(i). And because the burden the Authority asserted was the burden of redacting information that is not exempt, it did not demonstrate that compliance with the request would be unduly burdensome under Section 3(g).',
      proposition: 'The financial terms of a public body own agreements, including leases of public property, are not confidential commercial information under Section 7(1)(g), and a burden that consists of redacting non-exempt information cannot support an unduly burdensome refusal under Section 3(g).',
      letterText: 'In Binding Opinion 14-016 (2014), the Counselor held that a public authority improperly denied a request for the financial terms and square footage data in its lease agreements for the rental of public property under Sections 7(1)(g) and 7(1)(i), and improperly refused the request as unduly burdensome under Section 3(g), because the terms of the body own leases are not commercial or financial information obtained from a person or business, those terms relate to the receipt of public funds that Section 2.5 makes subject to disclosure, basic lease information is not valuable formulae, and the burden of redacting information that is not exempt cannot make compliance unduly burdensome.'
    },
    {
      id: '15-001', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-001 (2015)',
      keys: { what: ['denied'] },
      holding: 'The Illinois Department of Financial and Professional Regulation violated FOIA by denying a request for records of a State Board of Professional Engineers complaint investigation. Its written denial gave no detailed factual basis for the exemptions it cited, in violation of Sections 9(a) and 9(b); it refused to provide the responsive records to the Public Access Counselor for confidential review, in violation of Section 9.5(c); the Professional Engineering Practice Act does not prohibit disclosure of the investigatory records, so Section 7(1)(a) was inapplicable, and the Department failed to demonstrate by clear and convincing evidence that the records were exempt under Sections 7(1)(b), 7(1)(c), 7(1)(d)(ii), 7(1)(d)(iv), or 7(1)(f); and it failed to conduct a reasonable search for responsive board meeting minutes, in violation of Section 3(a). The Department was directed to provide all requested records, subject only to redaction of private information as defined in Section 2(c-5).',
      proposition: 'A body that refuses the Counselor the records for review, states no detailed factual basis in its denial, and offers only conclusory exemption claims has not carried its burden, and the records must be produced.',
      letterText: 'In Binding Opinion 15-001 (2015), the Counselor held that a department violated FOIA by refusing to provide records to the Public Access Counselor for review under Section 9.5(c), by failing to include a detailed factual basis for its claimed exemptions in its denial as Sections 9(a) and 9(b) require, and by failing to demonstrate by clear and convincing evidence that the records were exempt under Sections 7(1)(a), 7(1)(b), 7(1)(c), 7(1)(d)(ii), 7(1)(d)(iv), or 7(1)(f). The Counselor also held that the department violated Section 3(a) by failing to conduct a reasonable search for responsive meeting minutes.'
    },
    {
      id: '15-002', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-002 (2015)',
      keys: { exemption: '(f)' },
      holding: 'Correspondence with third parties who represent independent interests is not part of a public body deliberative process.',
      proposition: 'Outside parties advocacy is not the body own deliberation under Section 7(1)(f).',
      letterText: 'In Binding Opinion 15-002 (2015), the Counselor held that correspondence with third parties who represent independent interests is not part of a public body deliberative process.'
    },
    {
      id: '15-004', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-004 (2015)',
      keys: { what: ['denied'] },
      holding: 'A city violated FOIA by denying a request for a copy of a settlement agreement.',
      proposition: 'Settlement agreements are public records subject to disclosure.',
      letterText: 'In Binding Opinion 15-004 (2015), the Counselor held that a city violated FOIA by denying a request for a copy of a settlement agreement.'
    },
    {
      id: '15-006', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-006 (2015)',
      keys: { what: ['partial'], exemption: '(c)', topics: ['admin'] },
      holding: 'Franklin Hospital District violated FOIA by redacting physician compensation, including salary, bonuses, and incentives, from physician employment agreements under Sections 7(1)(b) and 7(1)(c). The amount of compensation paid is not a unique identifier including personal financial information under Section 7(1)(b), and because the compensation directly bears on the physicians\' public duties and on the District\'s use of public funds, which Section 2.5 makes public records, its disclosure is not an invasion of personal privacy under Section 7(1)(c). The District properly withheld the physicians\' home addresses as private information under Section 7(1)(b), but a post office box number is not a home address and had to be disclosed.',
      proposition: 'Compensation a public body pays its employees from public funds is subject to disclosure; it is not private information under Section 7(1)(b), and disclosing it is not an invasion of personal privacy under Section 7(1)(c).',
      letterText: 'In Binding Opinion 15-006 (2015), the Counselor held that a hospital district improperly redacted physician compensation from employment agreements, because the amount of compensation paid from public funds is not private information under Section 7(1)(b) and, as it directly bears on the physicians\' public duties, its disclosure is not an invasion of personal privacy under Section 7(1)(c).'
    },
    {
      id: '15-008', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-008 (2015)',
      keys: { exemption: '(f)', topics: ['factual'] },
      holding: 'A governor calendar that was prepared and maintained for public business is subject to disclosure.',
      proposition: 'An official schedule kept for public business is a factual public record.',
      letterText: 'In Binding Opinion 15-008 (2015), the Counselor held that a governor calendar prepared and maintained for public business is subject to disclosure.'
    },
    {
      id: '15-009', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-009 (2015)',
      keys: { what: ['denied'], exemption: '(c)' },
      holding: 'The Illinois Department of Transportation improperly denied surveillance videos of the Rend Lake Rest Area on Interstate 57 relating to a fatal traffic accident under Section 7(1)(c). The videos do not depict the accident itself or show the decedent after the accident occurred and do not contain graphic or gruesome details, the public interest in information shedding light on the circumstances surrounding a fatal traffic accident clearly outweighs any privacy rights of the decedent\'s family members, and IDOT failed to demonstrate by clear and convincing evidence that the videos are exempt.',
      proposition: 'Surveillance video of a fatal accident that shows no graphic or gruesome details is not exempt under Section 7(1)(c) where the public interest in the circumstances of the fatality outweighs family privacy.',
      letterText: 'In Binding Opinion 15-009 (2015), the Counselor held that IDOT improperly denied surveillance videos relating to a fatal traffic accident under Section 7(1)(c), because the videos do not depict the accident itself or contain graphic or gruesome details and the public interest in the circumstances surrounding the fatality clearly outweighs any privacy rights of the decedent\'s family members.'
    },
    {
      id: '15-010', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-010 (2015)',
      keys: { what: ['denied'], exemption: '(m)' },
      holding: 'The Governor\'s Office improperly denied lists of outside counsel used by the State under Section 7(1)(m). The office failed to demonstrate by clear and convincing evidence that the lists are protected attorney-client communications or work product: the lists contain no confidential legal advice or theories, mental impressions, or litigation plans, and contain only general information about the nature of legal services performed for public bodies, and the lists detail the use of public funds, which is expressly subject to inspection and copying under Section 2.5. To the extent the office possesses additional responsive information not reflected in the existing lists, compiling information already in its possession to respond would not constitute the creation of a new record.',
      proposition: 'General information about outside counsel and the nature of their work for public bodies is not privileged under Section 7(1)(m), and compiling information a body already possesses is not creating a new record.',
      letterText: 'In Binding Opinion 15-010 (2015), the Counselor held that the Governor\'s Office improperly denied lists of outside counsel under Section 7(1)(m), because the lists contain only general information about the nature of legal services performed for public bodies and no confidential legal advice, theories, mental impressions, or litigation plans, and records detailing the use of public funds are subject to disclosure under Section 2.5.'
    },
    {
      id: '15-011', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-011 (2015)',
      keys: { what: ['silence'] },
      holding: 'A body that fails to respond within the statutory period may not then deny the request as unduly burdensome.',
      proposition: 'Missing the clock forfeits the unduly burdensome argument.',
      letterText: 'In Binding Opinion 15-011 (2015), the Counselor held the same: a late body may not then deny the request as unduly burdensome.'
    },
    {
      id: '15-012', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-012 (2015)',
      keys: { what: ['silence', 'extended'] },
      holding: 'Chicago State University violated Section 3(d) by failing to comply with a request, deny it, or otherwise respond to it, in an opinion that also addressed extension of the response period.',
      proposition: 'Failure to respond at all is a violation, extension rules included.',
      letterText: 'In Binding Opinion 15-012 (2015), the Counselor held that a public body violated Section 3(d) of FOIA by failing to comply with a request, deny it, or otherwise respond to it.'
    },
    {
      id: '15-013', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-013 (2015)',
      keys: { what: ['silence'] },
      holding: 'Chicago State University violated Section 3(d) by failing to respond in any way to a September 15, 2015 request for copies of the records the University maintains under Sections 3.5(a)(1) through 3.5(a)(4) of the Act. The University also did not respond to the Public Access Bureau inquiries of October 1 and October 29, 2015, the second of which warned that the matter could be resolved on the available information.',
      proposition: 'Silence toward both the requester and the Counselor, even after a written warning that the review will be decided on the available information, is a Section 3(d) violation.',
      letterText: 'In Binding Opinion 15-013 (2015), the Counselor held that Chicago State University violated Section 3(d) by failing to respond to a FOIA request and by failing to answer the Public Access Bureau inquiries about that request.'
    },
    {
      id: '15-014', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-014 (2015)',
      keys: { what: ['denied'] },
      holding: 'The City of Danville improperly denied a request for records relating to the Danville Housing Task Force on the ground that the Task Force is not a public body subject to FOIA. The Task Force was organized by a City department to assist that department in planning the City\'s housing strategy and was coordinated by City staff using City resources, and because the records requested pertain to public business of the City and are in the City\'s possession, they are public records under Section 2(c) subject to disclosure, and the City asserted no Section 7 exemption for them.',
      proposition: 'Records in a public body\'s possession that pertain to its public business are disclosable under Section 2(c) even when they relate to a task force the body says is not itself a public body.',
      letterText: 'In Binding Opinion 15-014 (2015), the Counselor held that the City of Danville improperly denied a request for records relating to its Housing Task Force, because the records pertain to public business of the City and are in the City\'s possession and are therefore public records subject to disclosure under Section 2(c), regardless of whether the Task Force itself is a public body.'
    },
    {
      id: '15-015', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-015 (2015)',
      keys: { exemption: '(f)' },
      holding: 'Training materials are subject to disclosure.',
      proposition: 'Materials a body uses to train its own people are not deliberative process material.',
      letterText: 'In Binding Opinion 15-015 (2015), the Counselor held that training materials are subject to disclosure.'
    },
    {
      id: '16-001', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-001 (2016)',
      keys: { what: ['silence'] },
      holding: 'The Chicago Police Department violated Section 3(d) by never responding to a November 2, 2015 request for First Amendment worksheets and Crime Prevention Information Center communications. The only word the Counselor received was a December 17, 2015 note that the request was still open and a response should be forthcoming, and no response to the requester ever followed.',
      proposition: 'A promise that a response is forthcoming is not a response; a body that neither complies, extends, nor denies within five business days violates Section 3(d).',
      letterText: 'In Binding Opinion 16-001 (2016), the Counselor held that the Chicago Police Department violated Section 3(d) by failing to respond to a FOIA request at all, where the only communication was a note to the Counselor that the request was still open and a response should be forthcoming.'
    },
    {
      id: '16-002', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-002 (2016)',
      keys: { what: ['denied'], exemption: '(c)' },
      holding: 'The Illinois State Police violated FOIA by withholding crime scene and autopsy photographs of a decedent from her father, who was also the executor of her estate, under Section 7(1)(c). By requesting the photographs, the father consented to disclosure to himself of personal information concerning his daughter and waived his own personal privacy interest in withholding them from himself, and ISP articulated no legal rationale for withholding her personal information from her father, so ISP failed to demonstrate by clear and convincing evidence that the photographs were exempt from disclosure to him.',
      proposition: 'Section 7(1)(c) does not let a body withhold a decedent\'s photographs from her father and estate executor on privacy grounds when he has consented to disclosure to himself and the body offers no legal rationale for the withholding.',
      letterText: 'In Binding Opinion 16-002 (2016), the Counselor held that the Illinois State Police improperly withheld crime scene and autopsy photographs from the decedent\'s father and estate executor under Section 7(1)(c), because by requesting them he consented to disclosure to himself of personal information concerning his daughter, and the State Police articulated no legal rationale for withholding that information from him.'
    },
    {
      id: '16-003', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-003 (2016)',
      keys: { what: ['silence', 'extended'] },
      holding: 'Harvey School District 152 timely notified the requester that it was extending its response time, but it extended the time by six business days instead of the five Section 3(e) allows, and it then never responded within the extended period or at all, despite two inquiries from the Public Access Bureau. Failing to respond within the time permitted for an extension is a denial and violated Section 3(f).',
      proposition: 'An extension buys no more than five business days, and silence at the end of the extended period is a denial that violates Section 3(f).',
      letterText: 'In Binding Opinion 16-003 (2016), the Counselor held that Harvey School District 152 violated Section 3(f) by extending its response time by six business days instead of five and then failing to respond at all within the time permitted for the extension.'
    },
    {
      id: '16-004', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-004 (2016)',
      keys: { what: ['silence', 'extended'] },
      holding: 'A response under the Act is one of three things: provide the records, properly extend the time for response under Section 3(e), or deny the request in whole or in part. A body that does none of the three violates Sections 3(a) and 3(d), and an extension must be a proper Section 3(e) extension with timely notice.',
      proposition: 'An extension that is not proper under Section 3(e) is no response at all.',
      letterText: 'In Binding Opinion 16-004 (2016), the Counselor held that a response under the Act is one of three things: provide the records, properly extend the time for response under Section 3(e), or deny the request in whole or in part, and that a body which does none of the three violates Sections 3(a) and 3(d).'
    },
    {
      id: '16-005', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-005 (2016)',
      keys: { what: ['silence'] },
      holding: 'The Village of Dixmoor gave no response of any kind to a March 16, 2016 seven part request for salary, contractor payment, and legal fee records, and it also failed to answer three separate Public Access Bureau inquiries about the request. The Village violated Section 3(d), and it was precluded from treating the request as unduly burdensome or imposing copying fees.',
      proposition: 'Total silence, carried through repeated Counselor inquiries, violates Section 3(d) and costs the body any unduly burdensome claim and any copying fees.',
      letterText: 'In Binding Opinion 16-005 (2016), the Counselor held that a village that never responded to a FOIA request, and never answered three Public Access Bureau inquiries about it, violated Section 3(d) and was precluded from treating the request as unduly burdensome or imposing copying fees.'
    },
    {
      id: '16-006', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-006 (2016)',
      keys: { what: ['denied'] },
      holding: 'Emails pertaining to the transaction of public business on the personal email accounts of public employees are public records under Section 2(c). The Chicago Police Department violated the Act by failing to conduct a reasonably adequate search, because it did not seek responsive records from the personal email accounts of the named officers and it limited its search of department email accounts to a single proper name.',
      proposition: 'A search that skips personal accounts holding public business email, or that rests on one search term, is not a reasonably adequate search.',
      letterText: 'In Binding Opinion 16-006 (2016), the Counselor held that emails pertaining to the transaction of public business on the personal email accounts of public employees are public records under Section 2(c), and that a department violated the Act by failing to conduct a reasonably adequate search when it did not seek responsive records from the named officers\' personal email accounts and limited its search of department accounts to a single proper name.'
    },
    {
      id: '16-008', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-008 (2016)',
      keys: { what: ['burdensome'] },
      holding: 'An unduly burdensome denial of a categorical request was improper.',
      proposition: 'Categorical form alone does not make a request unduly burdensome.',
      letterText: 'In Binding Opinion 16-008 (2016), the Counselor held that an unduly burdensome denial of a categorical request was improper.'
    },
    {
      id: '16-009', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-009 (2016)',
      keys: { exemption: '(b)' },
      holding: 'Facebook and Skype account names are not private information. Home addresses, personal telephone numbers, Facebook account identification numbers and URLs, and wire transfer tracking numbers are private information that may be redacted from an otherwise disclosable record.',
      proposition: 'A public account name is not private information under Section 7(1)(b).',
      letterText: 'In Binding Opinion 16-009 (2016), the Counselor held that Facebook and Skype account names are not private information under Section 7(1)(b).'
    },
    {
      id: '16-010', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-010 (2016)',
      keys: { what: ['silence', 'extended'] },
      holding: 'Chicago Public Schools violated Section 3(d) by failing to respond to a July 1, 2016 request for Crowe Horwath invoices, payment records, and the engagement contract even within 10 business days. Its FOIA Center sent an automated email the same day claiming a five business day extension under Section 3(e)(vi), and then nothing followed: no compliance, no written denial, and no written agreement with the requester for more time. The opinion expressly did not decide whether the automated extension itself was proper.',
      proposition: 'Even measured against the extended period a body claims, silence after that period runs, with no written agreement for more time, violates Section 3(d).',
      letterText: 'In Binding Opinion 16-010 (2016), the Counselor held that Chicago Public Schools violated Section 3(d) by failing, even within the 10 business days covered by the extension notice its FOIA Center sent, to comply with a FOIA request, deny it in writing, or reach a written agreement with the requester for additional time.'
    },
    {
      id: '16-011', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-011 (2016)',
      keys: { what: ['silence'] },
      holding: 'The Housing Authority of Cook County violated Section 3(d). It first contacted the requester eleven business days after his July 19, 2016 request, worked with him to clarify the request, and received his written confirmation of the clarified scope on August 22, 2016, then never responded to the clarified request and did not answer the Public Access Bureau inquiries of September 22 and October 19, 2016. Even treating the August 22, 2016 clarification as a new request, the Authority made no timely response to it.',
      proposition: 'Clarification does not suspend the clock indefinitely: once a request is clarified, the body still must comply, extend under Section 3(e), or deny within five business days.',
      letterText: 'In Binding Opinion 16-011 (2016), the Counselor held that the Housing Authority of Cook County violated Section 3(d) by failing to respond to a FOIA request after obtaining a written clarification of its scope, and that even treating the clarification as a new request, no timely response followed.'
    },
    {
      id: '16-012', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-012 (2016)',
      keys: { exemption: '(a)', topics: ['admin'] },
      holding: 'The Personnel Record Review Act does not prohibit disclosure of public employee compensation information.',
      proposition: 'What a public employee is paid is not barred by the personnel records statute.',
      letterText: 'In Binding Opinion 16-012 (2016), the Counselor held that the Personnel Record Review Act does not prohibit disclosure of public employee compensation information.'
    },
    {
      id: '17-001', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-001 (2017)',
      keys: { exemption: '(d)(i)' },
      holding: 'The mere existence of an open investigation does not make records exempt under Section 7(1)(d)(i). The Illinois State Police failed to sustain that exemption for a field report because its assertion was conclusory and it did not demonstrate how disclosure would interfere with a pending or actually and reasonably contemplated law enforcement proceeding conducted by the State Police itself.',
      proposition: 'A Section 7(1)(d)(i) claim needs a specific showing of interference with the withholding body\'s own proceeding; an open investigation and a conclusory assertion are not enough.',
      letterText: 'In Binding Opinion 17-001 (2017), the Counselor held that the mere existence of an open investigation does not render records exempt under Section 7(1)(d)(i), and that a public body must demonstrate how disclosure of the records would interfere with a pending or actually and reasonably contemplated law enforcement proceeding conducted by the body that received the request.'
    },
    {
      id: '17-002', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-002 (2017)',
      keys: { what: ['silence'] },
      holding: 'The City of East St. Louis never complied with, extended, or denied a January 4, 2017 request for police pursuit records. Its FOIA officer forwarded the request to the police chief and city attorney and told the requester she had no control over the police department and no records on police matters, and the city manager later left a voicemail promising to work with the department, but the City issued no response under the Act, violating Section 3(d).',
      proposition: 'Forwarding a request inside the body and promising to work on it is not a response; the body itself must comply, extend, or deny under Section 3(d).',
      letterText: 'In Binding Opinion 17-002 (2017), the Counselor held that the City of East St. Louis violated Section 3(d) because forwarding a FOIA request to other city officials and promising to work on it is not a response, and the City never complied with, extended the time for, or denied the request.'
    },
    {
      id: '17-003', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-003 (2017)',
      keys: { exemption: '(g)' },
      holding: 'Financial terms of contracts, billing invoices, and budget documents related to a public body use of public funds are not exempt under Section 7(1)(g).',
      proposition: 'Section 7(1)(g) protects private parties information, not the government money trail.',
      letterText: 'In Binding Opinion 17-003 (2017), the Counselor held that financial terms of contracts, billing invoices, and budget documents related to a public body use of public funds are not exempt under Section 7(1)(g).'
    },
    {
      id: '17-005', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-005 (2017)',
      keys: { exemption: '(f)', topics: ['factual'] },
      holding: 'Statistical data is not exempt under Section 7(1)(f).',
      proposition: 'Numbers compiled by a body are factual material, not deliberation.',
      letterText: 'In Binding Opinion 17-005 (2017), the Counselor held that statistical data is not exempt under Section 7(1)(f).'
    },
    {
      id: '17-006', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-006 (2017)',
      keys: { what: ['denied', 'partial'] },
      holding: 'A public body response must include a factual basis supporting the exemptions it claims.',
      proposition: 'A denial that names an exemption without facts does not carry the body burden.',
      letterText: 'In Binding Opinion 17-006 (2017), the Counselor held that a public body response must include a factual basis supporting the exemptions it claims.'
    },
    {
      id: '17-007', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-007 (2017)',
      keys: { what: ['silence'] },
      holding: 'The City of Benton violated Section 3(d) by failing to provide, deny in whole or in part, or otherwise appropriately respond to a request for records of the city appointed airport board and city owned airport property. Because the City owned the airport, appointed the board directors, and had designated only one FOIA officer, that officer was obligated to respond; referring the requester to the airport board, which had no FOIA officer of its own, did not satisfy Section 3.',
      proposition: 'Referring a requester to a city appointed board that has no FOIA officer is not a response; the city FOIA officer must answer for records of the board and of city owned property.',
      letterText: 'In Binding Opinion 17-007 (2017), the Counselor held that a city violated Section 3(d) by failing to respond to a request for records of its appointed airport board, because the city owned the airport, appointed the board directors, and had designated only one FOIA officer, so referring the requester to the board did not satisfy Section 3.'
    },
    {
      id: '17-008', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-008 (2017)',
      keys: { what: ['silence'] },
      holding: 'The Office of the Governor never responded in writing to a March 10, 2017 request for the emails and schedule of Deputy Governor Leslie Munger. Its FOIA officer called about two weeks later, clarified the request, and said the records could be provided, but no records, extension, or written denial ever followed despite repeated follow up emails from the requester, and the Office also failed to answer two Public Access Bureau inquiries. The Office violated Section 3(d), and it was precluded from treating the request as unduly burdensome or imposing copying fees.',
      proposition: 'A telephone clarification call and a statement that records can be provided are not a response; the body must still comply, extend, or deny in writing within the statutory period.',
      letterText: 'In Binding Opinion 17-008 (2017), the Counselor held that the Office of the Governor violated Section 3(d) when, after a telephone call clarifying a FOIA request and stating the records could be provided, it never produced the records, extended its time for response, or denied the request in writing.'
    },
    {
      id: '17-009', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-009 (2017)',
      keys: { what: ['silence'] },
      holding: 'The City of Carlinville violated Section 3(d) by failing to respond to a March 18, 2017 request for card statements, phone statements, and training proofs. The City attorney told the Public Access Bureau that the City had sent records on April 7, 2017, but never provided the copy of the transmittal letter he said he would send, the requester reported that he never received a response, and the City did not answer the Bureau inquiries of March 29, April 24, and May 11, 2017.',
      proposition: 'An unproven claim that records were sent, with no transmittal proof produced to the Counselor and the requester reporting nonreceipt, does not establish a response.',
      letterText: 'In Binding Opinion 17-009 (2017), the Counselor held that the City of Carlinville violated Section 3(d) by failing to respond to a FOIA request, where the City produced no proof of the response its attorney claimed had been sent and the requester reported receiving nothing.'
    },
    {
      id: '17-010', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-010 (2017)',
      keys: { exemption: '(c)', topics: ['names'] },
      holding: 'The City of Rockford improperly redacted the names of a contractor\'s employees from certified payroll records. Names are personal information but are not highly personal or confidential, and the City did not demonstrate that disclosure would be highly objectionable to a reasonable person or that the employees\' privacy rights outweighed the public interest in records related to the use of public funds under Section 2.5. The City also failed Section 9(a) because its response did not notify the requester of the partial denial or give a detailed factual basis for the exemption.',
      proposition: 'Names in certified payroll records for work paid with public funds are not exempt under Section 7(1)(c) on a bare privacy assertion.',
      letterText: 'In Binding Opinion 17-010 (2017), the Counselor held that a city improperly redacted the names of a contractor\'s employees from certified payroll records, because names are not highly personal or confidential and the city did not demonstrate that disclosure would be highly objectionable to a reasonable person or that privacy outweighed the public interest in records related to the use of public funds.'
    },
    {
      id: '17-011', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-011 (2017)',
      keys: { exemption: '(d)', records: '911|emergency call' },
      holding: '911 call recordings are subject to disclosure.',
      proposition: 'Emergency call audio is a public record, not investigative material as a class.',
      letterText: 'In Binding Opinion 17-011 (2017), the Counselor held that 911 call recordings are subject to disclosure.'
    },
    {
      id: '17-012', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-012 (2017)',
      keys: { exemption: '(f)' },
      holding: 'Audio recordings of public meetings used to create minutes are subject to disclosure.',
      proposition: 'The working recording behind public minutes is not deliberative process material.',
      letterText: 'In Binding Opinion 17-012 (2017), the Counselor held that audio recordings of public meetings used to create minutes are subject to disclosure.'
    },
    {
      id: '17-014', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-014 (2017)',
      keys: { what: ['silence'] },
      holding: 'A public body may require a requester to specify a purpose only to determine commercial purpose or whether to grant a fee waiver, under Section 3(c). The Act contains no provision allowing a body to deny a request because of its view of the requester purpose. The opinion also notes, at note 15, that a body that misses its response deadline may not impose copying fees.',
      proposition: 'Purpose based denials, and fees after a missed deadline.',
      letterText: 'In Binding Opinion 17-014 (2017), the Counselor held that a public body may require a requester to specify a purpose only to determine commercial purpose or whether to grant a fee waiver, under Section 3(c), and that the Act contains no provision allowing a body to deny a request because of its view of the requester purpose.'
    },
    {
      id: '17-015', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-015 (2017)',
      keys: { what: ['silence'] },
      holding: 'The Office of the Governor violated Section 3(d) by never responding to a September 14, 2017 request for a log of FOIA requests it had received since July 1, 2017. The office also did not answer either of the two inquiries the Public Access Bureau sent it, on October 2 and October 16, 2017, about the unanswered request.',
      proposition: 'Total silence toward both the requester and the Counselor is a Section 3(d) violation, and the silent body is precluded from treating the request as unduly burdensome or imposing copying fees.',
      letterText: 'In Binding Opinion 17-015 (2017), the Counselor held that the Office of the Governor violated Section 3(d) by failing to respond in any way to a FOIA request for its FOIA log, and by failing to answer two inquiries from the Public Access Bureau about that request.'
    },
    {
      id: '18-001', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-001 (2018)',
      keys: { exemption: '(f)' },
      holding: 'A village president resignation letter does not involve a predecisional deliberative process.',
      proposition: 'A resignation letter is a finished act, not deliberation under Section 7(1)(f).',
      letterText: 'In Binding Opinion 18-001 (2018), the Counselor held that a village president resignation letter does not involve a predecisional deliberative process.'
    },
    {
      id: '18-002', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-002 (2018)',
      keys: { topics: ['names'] },
      holding: 'The names of municipal water account holders are subject to disclosure, and a city violated the Act by redacting non-exempt information from a record it furnished.',
      proposition: 'Names in a produced record are not private information to be blacked out as a class.',
      letterText: 'In Binding Opinion 18-002 (2018), the Counselor held that the names of municipal water account holders are subject to disclosure, and that a city violated the Act by redacting non-exempt information from a record it produced.'
    },
    {
      id: '18-003', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-003 (2018)',
      keys: { what: ['silence'] },
      holding: 'The City of East St. Louis violated Section 3(d) by never responding to an October 26, 2017 request for records of a meeting schedule for March through June 2016. The City Clerk told the Counselor on December 8, 2017 that she forwarded the request to the City Attorney, pointed to records given in response to an earlier request, and said the City would respond by December 11, 2017; no response to this request ever came, and City counsel later promised one before February 21, 2018 that also did not arrive by the date of the opinion.',
      proposition: 'Forwarding a request inside the body, answering an earlier request, and promising a response by a date certain are none of them a response to the request actually pending.',
      letterText: 'In Binding Opinion 18-003 (2018), the Counselor held that the City of East St. Louis violated Section 3(d) by failing to respond to a FOIA request, where the clerk had forwarded the request to the city attorney and promised the Counselor a response by December 11, 2017, and none ever came.'
    },
    {
      id: '18-004', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-004 (2018)',
      keys: { exemption: '(g)' },
      holding: 'Third party cost records submitted to a city related to a city funded redevelopment project are not exempt under Section 7(1)(g).',
      proposition: 'Costs submitted on a publicly funded project are the public money trail.',
      letterText: 'In Binding Opinion 18-004 (2018), the Counselor held that third party cost records submitted to a city related to a city funded redevelopment project are not exempt under Section 7(1)(g).'
    },
    {
      id: '18-005', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-005 (2018)',
      keys: { what: ['denied'], exemption: '(c)', topics: ['names'] },
      holding: 'A city violated FOIA by denying a request for records of its employees wages and salaries for 2016 and 2017 under Section 7(1)(c). Under Section 2.5, records relating to the use of public funds of a unit of local government are public records, and the amount of compensation paid to each employee is subject to disclosure unless otherwise expressly exempted. The identity of employees and the amount of their wages and salaries directly bears on the performance of their public duties, and the city did not sustain its burden of demonstrating that disclosure would constitute a clearly unwarranted invasion of personal privacy.',
      proposition: 'Public employee wages and salaries are records of the use of public funds under Section 2.5 and are not exempt personal information under Section 7(1)(c).',
      letterText: 'In Binding Opinion 18-005 (2018), the Counselor held that a city improperly denied a request for its employees wages and salaries under Section 7(1)(c), because employee compensation is paid from public funds, directly bears on the performance of public duties, and its disclosure is not a clearly unwarranted invasion of personal privacy.'
    },
    {
      id: '18-006', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-006 (2018)',
      keys: { what: ['silence'] },
      holding: 'The Village of Washington Park never responded to any of three FOIA requests submitted on February 21, 2018, seeking fire department meeting minutes, a personnel meeting recording, and personnel policies, and it also failed to answer two inquiries from the Public Access Bureau, violating Section 3(d).',
      proposition: 'Silence on multiple requests, and silence toward the Counselor as well, violates Section 3(d).',
      letterText: 'In Binding Opinion 18-006 (2018), the Counselor held that the Village of Washington Park violated Section 3(d) by failing to respond to any of three FOIA requests and by failing to answer the Public Access Bureau inquiries about them.'
    },
    {
      id: '18-007', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-007 (2018)',
      keys: { what: ['burdensome'] },
      holding: 'The Illinois Department of Corrections improperly denied a request as an unduly burdensome repeated request. When a body denies a request on that basis, the burden of justifying the denial rests on the body.',
      proposition: 'A repeated request label is the agency determination to prove, not the requester one to disprove.',
      letterText: 'In Binding Opinion 18-007 (2018), the Counselor held that a public body improperly denied a request as an unduly burdensome repeated request, and that the burden of justifying such a denial rests on the public body.'
    },
    {
      id: '18-008', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-008 (2018)',
      keys: { what: ['burdensome'] },
      holding: 'A denial of a request as an unduly burdensome repeated request was improper.',
      proposition: 'Repeat request denials under Section 3(g) fail when the body cannot carry its burden.',
      letterText: 'In Binding Opinion 18-008 (2018), the Counselor held that a denial of a request as an unduly burdensome repeated request was improper.'
    },
    {
      id: '18-009', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-009 (2018)',
      keys: { what: ['partial'], exemption: '(b)' },
      holding: 'A city department violated FOIA by redacting property index numbers from records it furnished, claiming they were private information under Section 7(1)(b) and personal information under Section 7(1)(c). A property index number identifies a specific parcel of property, not a particular individual, and property index numbers are readily available to the public on governmental websites and subject to public inspection under Section 9-45 of the Property Tax Code, so the department did not sustain its burden of demonstrating they are private information within Section 2(c-5) or highly personal information whose disclosure would be an unwarranted invasion of personal privacy.',
      proposition: 'Identifiers of property rather than persons, which State law makes publicly accessible, are not private information under Section 7(1)(b).',
      letterText: 'In Binding Opinion 18-009 (2018), the Counselor held that a city department improperly redacted property index numbers under Sections 7(1)(b) and 7(1)(c), because a property index number identifies a parcel of property rather than an individual and such numbers are publicly accessible under the Property Tax Code.'
    },
    {
      id: '18-010', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-010 (2018)',
      keys: { exemption: '(c)' },
      holding: 'Settlement agreement general allegations against a public body are subject to disclosure.',
      proposition: 'What a settlement says the body was accused of is not the body private information.',
      letterText: 'In Binding Opinion 18-010 (2018), the Counselor held that settlement agreement general allegations against a public body are subject to disclosure.'
    },
    {
      id: '18-011', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-011 (2018)',
      keys: { what: ['silence'] },
      holding: 'The Village of Alorton Police Department never responded to a May 17, 2018 request for reports concerning three named individuals and one specific address, despite follow up emails and telephone calls from the requester, and it never answered the Public Access Bureau letter, telephone message, or follow up letter either. The Department violated Section 3(d), and it was precluded from treating the request as unduly burdensome or imposing copying fees.',
      proposition: 'A department that answers neither the requester nor the Counselor violates Section 3(d), however the requester follows up.',
      letterText: 'In Binding Opinion 18-011 (2018), the Counselor held that a police department that never responded to a FOIA request, despite follow up emails and calls from the requester and repeated Public Access Bureau inquiries, violated Section 3(d).'
    },
    {
      id: '18-013', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-013 (2018)',
      keys: { what: ['burdensome'] },
      holding: 'An unduly burdensome denial of a categorical request was improper.',
      proposition: 'Categorical form alone does not make a request unduly burdensome.',
      letterText: 'In Binding Opinion 18-013 (2018), the Counselor held that an unduly burdensome denial of a categorical request was improper.'
    },
    {
      id: '18-014', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-014 (2018)',
      keys: { what: ['silence'] },
      holding: 'The Cook County Assessor\'s Office violated Section 3(d) by failing to respond to a June 22, 2018 request for 2017 property tax exemption records for a specific Property Index Number. On August 2, 2018, the FOIA Officer told the Public Access Bureau by telephone that he had received the request and that the office would respond, but no response to the requester ever came.',
      proposition: 'A FOIA officer statement that the body received the request and will respond is not itself a response under Section 3(d).',
      letterText: 'In Binding Opinion 18-014 (2018), the Counselor held that the Cook County Assessor\'s Office violated Section 3(d) by failing to respond to a FOIA request after its FOIA Officer confirmed receipt of the request and stated that the office would respond.'
    },
    {
      id: '18-016', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-016 (2018)',
      keys: { what: ['denied'], exemption: '7.5(bb)' },
      holding: 'The Rock Island Police Department violated FOIA by denying a request for a traffic crash report under Section 7.5(bb), asserting that section 1-7(A) of the Juvenile Court Act of 1987 seals all juvenile records. Section 1-7(A) restricts law enforcement records that relate to a minor who has been investigated, arrested, or taken into custody; the minors in the crash report were passengers listed as victims and witnesses, and none of them was investigated, arrested, or taken into custody in connection with the crash. The report is therefore not a juvenile record whose disclosure the Juvenile Court Act prohibits, and Section 7.5(bb) does not exempt it.',
      proposition: 'The Juvenile Court Act does not seal every law enforcement record that mentions a minor; a traffic crash report naming minors only as passengers, victims, or witnesses is not a juvenile record exempt under Section 7.5(bb).',
      letterText: 'In Binding Opinion 18-016 (2018), the Counselor held that a police department improperly denied a request for a traffic crash report under Section 7.5(bb), because a report in which minors appear only as passengers, victims, or witnesses, and none was investigated, arrested, or taken into custody, is not a juvenile record whose disclosure the Juvenile Court Act of 1987 prohibits.'
    },
    {
      id: '18-017', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-017 (2018)',
      keys: { what: ['silence'] },
      holding: 'The Chicago Police Department violated Section 3(d) by never responding to a July 27, 2018 request for records of a July 16, 2018 vehicle accident. The department confirmed receipt and assigned a reference number the same day, and months later told the Counselor only that the assigned officer was on furlough and that two body worn camera videos were still in review; the requester still had no response when the opinion issued on December 31, 2018.',
      proposition: 'A receipt confirmation and a reference number are not a response, and word that records are still in review, sent to the Counselor rather than the requester, does not satisfy Section 3(d).',
      letterText: 'In Binding Opinion 18-017 (2018), the Counselor held that the Chicago Police Department violated Section 3(d) by failing to respond to a FOIA request after confirming receipt and assigning it a reference number, where its only later word was to the Counselor that two body worn camera videos were still in review.'
    },
    {
      id: '18-018', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-018 (2018)',
      keys: { exemption: '(c)' },
      holding: 'A water reclamation district violated FOIA by withholding complaints against a named police officer and related documentation. The records concerned two complaints alleging improper conduct while the officer was on duty, so they directly bore on the public duties of the officer, and the disclosure of information that bears on the public duties of public employees and officials is not an invasion of personal privacy under Section 7(1)(c). The identifying information of the complainants could be redacted under Section 7(1)(c).',
      proposition: 'Complaints about an employees on duty conduct bear on public duties and are not exempt under Section 7(1)(c), though complainant identifying information may be redacted.',
      letterText: 'In Binding Opinion 18-018 (2018), the Counselor held that records of complaints alleging improper conduct by a police officer while on duty directly bore on the public duties of the officer and were not exempt under Section 7(1)(c), because disclosure of information that bears on the public duties of public employees and officials is not an invasion of personal privacy, subject only to redaction of the identifying information of the complainants.'
    },
    {
      id: '19-001', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-001 (2019)',
      keys: { what: ['denied'] },
      holding: 'A police department violated FOIA by denying body camera recordings of a motor vehicle collision to the attorney for a subject of the encounter. Section 10-20(b)(3) of the Law Enforcement Officer-Worn Body Camera Act requires disclosure of a recording, in accordance with FOIA, to the subject of the encounter or to the attorney for that subject, and that provision is not limited to recordings that have been flagged; reading such a limitation into it would add a limit the General Assembly did not express.',
      proposition: 'A subject of a body camera encounter, or the attorney for that subject, is entitled to the recording under Section 10-20(b)(3) of the Body Camera Act whether or not the recording was flagged.',
      letterText: 'In Binding Opinion 19-001 (2019), the Counselor held that Section 10-20(b)(3) of the Law Enforcement Officer-Worn Body Camera Act requires disclosure of a body camera recording to the subject of the encounter or to the attorney for that subject in accordance with FOIA, and that this duty is not limited to recordings that have been flagged.'
    },
    {
      id: '19-003', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-003 (2019)',
      keys: { what: ['silence'] },
      holding: 'The Village of Ringwood violated Section 3(d) by failing to respond in any way to an October 30, 2018 request for recordings and minutes of Village Board and committee meetings and issues of the Village newsletter since April 2016. The Village also did not respond to the Public Access Bureau letters of November 15 and November 30, 2018, or to a December 17, 2018 voicemail from the Bureau.',
      proposition: 'Complete silence, to the requester and to the Counselor alike, violates Section 3(d).',
      letterText: 'In Binding Opinion 19-003 (2019), the Counselor held that the Village of Ringwood violated Section 3(d) by failing to respond to a FOIA request and by failing to answer any of the Public Access Bureau inquiries about it.'
    },
    {
      id: '19-005', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-005 (2019)',
      keys: { exemption: '(f)', topics: ['factual'] },
      holding: 'Section 7(1)(f) does not exempt purely factual information unless it is inextricably intertwined with deliberative material. A police department was directed to disclose a calendar that was a listing of officers with their work schedules and duties, because the entries were purely factual.',
      proposition: 'Listings, schedules, and other purely factual records are factual records, and an exemption aimed at protected content does not reach them on that character alone.',
      letterText: 'In Binding Opinion 19-005 (2019), the Counselor held that Section 7(1)(f) does not exempt purely factual information, and directed a police department to disclose a calendar that was a listing of officers with their work schedules and duties, because the entries were purely factual.'
    },
    {
      id: '19-006', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-006 (2019)',
      keys: { what: ['silence'] },
      holding: 'The Village of Dolton never gave a written response to an April 9, 2019 request for collective bargaining and financial records. When the Public Access Bureau reached the FOIA officer by telephone on July 25, 2019, she confirmed the Village had received the request but said the volume of records meant she could not give a timeframe for responding. The Village had not complied, extended the time for response under Section 3(e), or denied the request, violating Section 3(d).',
      proposition: 'Confirming receipt by telephone and citing volume, without a Section 3(e) extension or any response date, does not answer a request under Section 3(d).',
      letterText: 'In Binding Opinion 19-006 (2019), the Counselor held that the Village of Dolton violated Section 3(d) because its FOIA officer confirmed receipt of a request by telephone but could give no timeframe for responding, and the Village never complied with, extended the time for, or denied the request.'
    },
    {
      id: '19-007', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-007 (2019)',
      keys: { exemption: '(g)' },
      holding: 'Reports of manganese throughputs submitted to a city public health department are not exempt under Section 7(1)(g).',
      proposition: 'Regulatory filings submitted to a public body are not the filer trade secrets as a class.',
      letterText: 'In Binding Opinion 19-007 (2019), the Counselor held that reports of manganese throughputs submitted to a city public health department are not exempt under Section 7(1)(g).'
    },
    {
      id: '19-008', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-008 (2019)',
      keys: { exemption: '(c)' },
      holding: 'Section 7(1)(c) does not provide a basis for withholding police report narratives, and Supreme Court Rule 415(c) does not either.',
      proposition: 'A police narrative is not exempt merely because it is a police narrative.',
      letterText: 'In Binding Opinion 19-008 (2019), the Counselor held that Section 7(1)(c) does not provide a basis for withholding police report narratives, and that Supreme Court Rule 415(c) does not either.'
    },
    {
      id: '19-010', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-010 (2019)',
      keys: { what: ['denied'] },
      holding: 'A city violated FOIA by denying body camera recordings of an in custody death. The recordings were flagged, so they were subject to disclosure unless the city proved by clear and convincing evidence that an exemption applied. The Police and Community Relations Improvement Act does not specifically prohibit disclosure, so Section 7(1)(a) was inapplicable, and the city set forth no facts showing how disclosure of these particular recordings would interfere with an ongoing investigation or law enforcement proceedings under Section 7(1)(d)(i) or (d)(vii), endanger life or physical safety under Section 7(1)(d)(vi), or create a substantial likelihood of depriving a person of a fair trial or impartial hearing under Section 7(1)(d)(iii).',
      proposition: 'Flagged body camera recordings must be disclosed unless the body proves an exemption with facts about those recordings; citing the Section 7(1)(d) exemptions without such facts fails.',
      letterText: 'In Binding Opinion 19-010 (2019), the Counselor held that flagged body camera recordings of an in custody death were subject to disclosure, that the Police and Community Relations Improvement Act does not specifically prohibit their disclosure under Section 7(1)(a), and that the city failed to set forth facts showing how disclosure of those particular recordings would interfere with an investigation or proceedings, endanger any person, or create a substantial likelihood of depriving a person of a fair trial or impartial hearing under Section 7(1)(d).'
    },
    {
      id: '19-011', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-011 (2019)',
      keys: { what: ['silence'] },
      holding: 'The Cook County Assessor\'s Office violated Section 3(d) by never responding to a July 9, 2019 request for permit applications, permits, denials, and correspondence for five Lincolnwood properties. The requester asked for status updates on July 16 and July 18, 2019 and could not even leave a telephone message because the office voicemail system reported it was out of storage, and the office also never answered the inquiries the Public Access Bureau sent on August 1 and August 23, 2019.',
      proposition: 'A body that answers neither the requester nor the Counselor, across repeated written inquiries, violates Section 3(d).',
      letterText: 'In Binding Opinion 19-011 (2019), the Counselor held that the Cook County Assessor\'s Office violated Section 3(d) by failing to respond at all to a FOIA request, and by failing to answer two inquiries from the Public Access Bureau about it.'
    },
    {
      id: '19-013', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-013 (2019)',
      keys: { what: ['silence'] },
      holding: 'A public body has an obligation to preserve records after receiving a FOIA request, and the City of Bunker Hill violated FOIA by failing to provide the record requested from it.',
      proposition: 'Receipt of a request freezes the records; the body cannot let them go and then answer.',
      letterText: 'In Binding Opinion 19-013 (2019), the Counselor held that a public body has an obligation to preserve records after receiving a FOIA request, and that the City of Bunker Hill violated FOIA by failing to provide the record requested from it.'
    },
    {
      id: '20-002', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-002 (2020)',
      keys: { what: ['silence'] },
      holding: 'Kankakee County never gave a written response to an October 21, 2019 request for its agreements with World Fuel Services, Inc. and the ordinances and resolutions authorizing them. Its FOIA officer confirmed the County had received the request and told the requester the County was still searching for the records, and the requester was once sent a response email meant for a different requester, but the County never complied, extended its time under Section 3(e), or denied the request, and it did not answer the Public Access Bureau inquiries. The County violated Section 3(d), and it was precluded from treating the request as unduly burdensome or imposing copying fees.',
      proposition: 'Telling a requester the search is still under way is not a response; without compliance, a Section 3(e) extension, or a written denial, the body violates Section 3(d) no matter how long the search runs.',
      letterText: 'In Binding Opinion 20-002 (2020), the Counselor held that a county violated Section 3(d) when it confirmed receipt of a FOIA request and said it was still searching for the records, but never produced them, extended its time under Section 3(e), or denied the request in writing.'
    },
    {
      id: '20-003', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-003 (2020)',
      side: 'agency',
      keys: { what: ['partial'], exemption: '(c)', topics: ['names'] },
      holding: 'The Illinois Department of Agriculture violated FOIA by redacting the names of owners, principal officers, and board members, and the facility addresses, from adult use cultivation center license applications, because the Cannabis Regulation and Tax Act does not prohibit disclosure of those applications. But the Department properly redacted the dates of birth of principal officers and board members under Section 7(1)(c): dates of birth are highly personal information, and no legitimate public interest in disclosing them outweighed the privacy rights of those individuals.',
      proposition: 'A requester loses the part of a fight that demands dates of birth of private individuals, even public facing officers of a licensed business: dates of birth are highly personal information whose disclosure is a clearly unwarranted invasion of personal privacy under Section 7(1)(c).',
      warningText: 'Warning: in Binding Opinion 20-003 (2020), the Counselor ordered the names and addresses on license applications disclosed but upheld the redaction of dates of birth, holding that dates of birth are highly personal and that no legitimate public interest in them outweighed the privacy rights of the individuals.'
    },
    {
      id: '20-005', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-005 (2020)',
      keys: { exemption: '(d)(iii)' },
      holding: 'The Winnebago County Sheriff office improperly withheld squad car video, dispatch audio, and a written critique of a traffic stop and fatal accident under Section 7(1)(d)(iii). The office identified a pending civil lawsuit and asserted in conclusory terms that disclosure would taint the jury pool, but it did not explain with specific facts how disclosure would deprive the defendants of a fair trial, so it did not sustain its burden of demonstrating by clear and convincing evidence that the records were exempt.',
      proposition: 'A conclusory fair trial assertion under Section 7(1)(d)(iii), without specific facts, does not meet the clear and convincing burden.',
      letterText: 'In Binding Opinion 20-005 (2020), the Counselor held that a body did not sustain its burden under Section 7(1)(d)(iii) where it offered only a conclusory assertion that disclosure would taint the jury pool for a pending civil lawsuit, without explaining with specific facts how disclosure would deprive a person of a fair trial.'
    },
    {
      id: '20-006', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-006 (2020)',
      keys: { exemption: '(g)' },
      holding: 'A public body failed to prove that records of a third party contractor providing medical care to inmates were trade secrets or commercial or financial information under Section 7(1)(g).',
      proposition: 'A contractor label is not proof; Section 7(1)(g) must be proved record by record.',
      letterText: 'In Binding Opinion 20-006 (2020), the Counselor held that a public body failed to prove that records of a third party contractor providing medical care to inmates were trade secrets or commercial or financial information under Section 7(1)(g).'
    },
    {
      id: '20-008', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-008 (2020)',
      keys: { exemption: '(a)' },
      holding: 'The Juvenile Court Act does not prohibit disclosure of police records where a minor is a victim.',
      proposition: 'The Juvenile Court Act is not a blanket bar under Section 7(1)(a).',
      letterText: 'In Binding Opinion 20-008 (2020), the Counselor held that the Juvenile Court Act does not prohibit disclosure of police records where a minor is a victim.'
    },
    {
      id: '20-009', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-009 (2020)',
      keys: { exemption: '(d)(i)', records: 'arrest report' },
      holding: 'A police department improperly withheld arrest reports and a field case report under Section 7(1)(d)(i). Section 2.15(a) requires disclosure of certain basic information about each arrest, and the department did not prove that any exception in Section 2.15(c) applied to the arrest reports. Its statement that prosecutions were pending for two of the arrestees was insufficient to demonstrate that disclosure of the records would interfere with the prosecutions, so it did not prove by clear and convincing evidence that the records were exempt under Section 7(1)(d)(i).',
      proposition: 'That a prosecution is pending, without more, does not prove that disclosure of arrest reports would interfere with it under Section 7(1)(d)(i).',
      letterText: 'In Binding Opinion 20-009 (2020), the Counselor held that a police department improperly withheld arrest reports and a field case report under Section 7(1)(d)(i), because a statement that prosecutions were pending was insufficient to demonstrate that disclosure would interfere with those prosecutions, and the department did not prove that any Section 2.15(c) exception applied to the arrest reports.'
    },
    {
      id: '20-010', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-010 (2020)',
      keys: { what: ['silence'] },
      holding: 'The Cook County Assessor\'s Office violated Section 3(d) by never responding to a September 29, 2020 request, filed through its online form, for the application, legal descriptions, and drawings for the division of an identified parcel. The office ignored written inquiries from the Public Access Bureau on October 30, November 12, and December 3, 2020, and its only contact was a December 15, 2020 voicemail saying a response was being prepared and was expected within ten days; no written response ever reached the requester.',
      proposition: 'A voicemail to the Counselor saying a response is being prepared is not a response to the requester under Section 3(d).',
      letterText: 'In Binding Opinion 20-010 (2020), the Counselor held that the Cook County Assessor\'s Office violated Section 3(d) by failing to respond to a FOIA request submitted through its online form, where its only contact was a voicemail to the Counselor saying a response was being prepared and expected within ten days.'
    },
    {
      id: '21-001', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-001 (2021)',
      keys: { what: ['burdensome', 'voluminous'] },
      holding: 'A body may not deny a request as unduly burdensome under Section 3(g) without first conferring with the requester in an effort to narrow the request.',
      proposition: 'No conferring, no unduly burdensome denial.',
      letterText: 'In Binding Opinion 21-001 (2021), the Counselor held that a body may not deny a request as unduly burdensome under Section 3(g) without first conferring with the requester in an effort to narrow the request.'
    },
    {
      id: '21-002', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-002 (2021)',
      side: 'agency',
      keys: { what: ['denied'], exemption: '(a)', topics: ['names'] },
      holding: 'The Village of Bartlett Police Department properly denied a request for records concerning a complaint and an investigation touching a child victim of a criminal sexual offense. The Juvenile Court Act provision the Village cited did not apply because the suspect was an adult, but section 3 of the Privacy of Child Victims of Criminal Sexual Offenses Act prohibits disclosure of information identifying a child victim, so that information was exempt under Section 7(1)(a); private information was properly withheld under Section 7(1)(b); and the Village proved under Section 7(1)(c) that the privacy interests of the alleged victim and the suspect outweighed the requester interest and the public interest in disclosure.',
      proposition: 'A requester loses where the records identify a child who is a victim or alleged victim of a criminal sexual offense: identifying information is prohibited from disclosure by statute, and the Section 7(1)(c) balance can go entirely to the body even against a news media requester.',
      warningText: 'Warning: in Binding Opinion 21-002 (2021), the Counselor upheld a denial of records identifying a child victim of a criminal sexual offense, because a State statute prohibits disclosure of that identifying information and the privacy interests of the alleged victim and the suspect outweighed the public interest in disclosure.'
    },
    {
      id: '21-004', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-004 (2021)',
      keys: { exemption: '(f)' },
      holding: 'Correspondence with third parties who represent independent interests is not part of a public body deliberative process.',
      proposition: 'Outside parties advocacy is not the body own deliberation under Section 7(1)(f).',
      letterText: 'In Binding Opinion 21-004 (2021), the Counselor held that correspondence with third parties who represent independent interests is not part of a public body deliberative process.'
    },
    {
      id: '21-005', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-005 (2021)',
      keys: { exemption: '(d)', topics: ['admin'] },
      holding: 'A police department improperly withheld basic employee attendance records. Routine attendance records are not exempt under Section 7(1)(d)(v) or Section 7(1)(d)(vi).',
      proposition: 'Routine administrative records of a police department are not investigative records under Section 7(1)(d).',
      letterText: 'In Binding Opinion 21-005 (2021), the Counselor held that a police department improperly withheld basic employee attendance records, which are not exempt under Section 7(1)(d)(v) or Section 7(1)(d)(vi); routine records of who was on duty are administrative, not investigative.'
    },
    {
      id: '21-007', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-007 (2021)',
      keys: { topics: ['names'] },
      holding: 'Names are not exempt as personal information absent private or confidential circumstances that outweigh the public interest in disclosure. A city clerk office improperly withheld the names of people who received residential parking exception letters.',
      proposition: 'A name, without more, is not exempt personal or private information.',
      letterText: 'In Binding Opinion 21-007 (2021), the Counselor held that names are not exempt as personal information absent private or confidential circumstances that outweigh the public interest in disclosure, and directed disclosure of the names of people who had received residential parking exception letters.'
    },
    {
      id: '21-008', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-008 (2021)',
      keys: { what: ['silence', 'extended'] },
      holding: 'The Office of the Mayor of the City of Chicago acknowledged a June 17, 2021 request for text messages between Mayor Lori Lightfoot and two named Loretto Hospital figures and extended its time to respond by five business days under Section 3(e)(vii), but it then let the extended period expire on July 6, 2021 with no response. The requester never agreed in writing to a longer extension, and later messages from the FOIA officer saying the request was still being processed, with no anticipated response time, were not a response. The Office violated Section 3(d).',
      proposition: 'Once a Section 3(e) extension runs out, only a written agreement with the requester buys more time; status updates about continued processing do not.',
      letterText: 'In Binding Opinion 21-008 (2021), the Counselor held that a body that extended its response time by five business days under Section 3(e)(vii) and then let the extended period expire without responding violated Section 3(d), because the requester had not agreed in writing to any longer extension.'
    },
    {
      id: '21-010', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-010 (2021)',
      keys: { topics: ['names'] },
      holding: 'The names of city employees who engaged in misconduct are subject to disclosure.',
      proposition: 'An employee name attached to misconduct on duty is not exempt personal information.',
      letterText: 'In Binding Opinion 21-010 (2021), the Counselor held that the names of city employees who engaged in misconduct are subject to disclosure.'
    },
    {
      id: '21-012', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-012 (2021)',
      keys: { exemption: '(d)', records: '911|response time|emergency' },
      holding: '911 response times are subject to disclosure.',
      proposition: 'Response time data is a factual record of agency performance, not investigative material.',
      letterText: 'In Binding Opinion 21-012 (2021), the Counselor held that 911 response times are subject to disclosure.'
    },
    {
      id: '22-001', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-001 (2022)',
      side: 'agency',
      keys: { what: ['denied'], exemption: '(m)' },
      holding: 'The Kane County State\'s Attorney\'s Office properly denied a request under Section 7(1)(m). The withheld record was a confidential attorney client communication created for the purpose of providing legal guidance to County Board members on a specific issue, and the office sustained its burden of proving that by clear and convincing evidence. Communications between an attorney and a client for the primary purpose of managing general public relations issues do not fall within the scope of the attorney client privilege, but this record provided legal guidance and did not provide public relations advice or devise a strategy for conveying information to the public or the media.',
      proposition: 'A requester loses where the withheld record is genuinely a confidential communication in which the body attorney gives legal advice on a specific issue: Section 7(1)(m) protects it, and the public relations argument helps only if the primary purpose of the record was public relations rather than legal guidance.',
      warningText: 'Warning: in Binding Opinion 22-001 (2022), the Counselor upheld a denial under Section 7(1)(m) because the record was a confidential attorney client communication created to give legal guidance on a specific issue, not public relations advice.'
    },
    {
      id: '22-002', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-002 (2022)',
      keys: { exemption: '(d)(vii)' },
      holding: 'Section 7(1)(d)(vii) requires the public body to prove that the investigation is ongoing and that disclosure of the information would obstruct the investigation. A village police department violated the Act by improperly denying a request.',
      proposition: 'Under Section 7(1)(d)(vii), ongoing status alone is not enough; obstruction by disclosure must be proved.',
      letterText: 'In Binding Opinion 22-002 (2022), the Counselor held that Section 7(1)(d)(vii) requires the body to prove two things: that the investigation is ongoing, and that disclosure of the information would obstruct it.'
    },
    {
      id: '22-004', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-004 (2022)',
      keys: { exemption: '(c)' },
      holding: 'An email from a police chief to staff concerning policies, procedures, and employee conduct is not exempt under Section 7(1)(c) or Section 7(1)(f).',
      proposition: 'Management communications about how a department runs are public records.',
      letterText: 'In Binding Opinion 22-004 (2022), the Counselor held that an email from a police chief to staff concerning policies, procedures, and employee conduct is not exempt under Section 7(1)(c) or Section 7(1)(f).'
    },
    {
      id: '22-005', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-005 (2022)',
      keys: { exemption: '(c)' },
      holding: 'Complaints alleging public employee misconduct are subject to disclosure and are not exempt under Section 7(1)(c) or Section 7(1)(f).',
      proposition: 'A misconduct complaint against a public employee is a record about the government, not the employee private life.',
      letterText: 'In Binding Opinion 22-005 (2022), the Counselor held that complaints alleging public employee misconduct are subject to disclosure and are not exempt under Section 7(1)(c) or Section 7(1)(f).'
    },
    {
      id: '22-009', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-009 (2022)',
      side: 'agency',
      keys: { what: ['denied'], exemption: '7.5(zz)', topics: ['names'] },
      holding: 'The City of Berwyn properly denied a request for identifying information for each City employee in a position covered by the collective bargaining agreement with SEIU Local 73, including full names, work contact information, and each employee union. Section 7.5(zz) of FOIA exempts information prohibited from disclosure under the Illinois Public Labor Relations Act, and Section 6(c-5) of that Act prohibits disclosing any information personally identifying employee membership or membership status in a labor organization. Answering the request would necessarily have revealed which specific employees are members of the union or eligible to join it as part of the bargaining unit.',
      proposition: 'A requester loses where answering would identify which named employees belong to, or are eligible for, a union: information personally identifying employee union membership or membership status is prohibited from disclosure by the Illinois Public Labor Relations Act and exempt under Section 7.5(zz).',
      warningText: 'Warning: in Binding Opinion 22-009 (2022), the Counselor held that a city properly denied a request that would have identified which employees are union members or eligible for the bargaining unit, because the Illinois Public Labor Relations Act prohibits disclosing information personally identifying union membership or membership status.'
    },
    {
      id: '22-011', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-011 (2022)',
      keys: { exemption: '(c)' },
      holding: 'Applications of individuals who were not appointed to a village board are not exempt under Section 7(1)(c) or Section 7(1)(f).',
      proposition: 'Applying for public office puts the application in the public record.',
      letterText: 'In Binding Opinion 22-011 (2022), the Counselor held that applications of individuals who were not appointed to a village board are not exempt under Section 7(1)(c) or Section 7(1)(f).'
    },
    {
      id: '22-013', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-013 (2022)',
      keys: { exemption: '(m)' },
      holding: 'Evidentiary and discovery rules do not exempt a letter that a private attorney wrote to a public body on behalf of clients.',
      proposition: 'A letter sent to a public body by an outside lawyer is a public record of the body.',
      letterText: 'In Binding Opinion 22-013 (2022), the Counselor held that evidentiary and discovery rules do not exempt a letter that a private attorney wrote to a public body on behalf of clients.'
    },
    {
      id: '22-014', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-014 (2022)',
      keys: { what: ['silence', 'extended'] },
      holding: 'The Cook County State\'s Attorney\'s Office violated Section 3(d). It acknowledged a September 29, 2022 request on the day it was filed and on October 4, 2022 extended its response time by five business days under Section 3(e), then neither complied with the request nor denied it in writing within the extended period. The requester never agreed in writing to any longer extension, and no substantive response was ever provided.',
      proposition: 'A Section 3(e) extension buys five business days only: when that period runs with no compliance and no written denial, and no written agreement for more time, the body violates Section 3(d).',
      letterText: 'In Binding Opinion 22-014 (2022), the Counselor held that the Cook County State\'s Attorney\'s Office violated Section 3(d) by extending its response time by five business days under Section 3(e) and then failing to comply with or deny the request within the extended period, with no written agreement for a longer extension.'
    },
    {
      id: '23-001', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-001 (2023)',
      keys: { what: ['silence'] },
      holding: 'Proviso Township High School District 209 never responded to an August 12, 2022 request for records on teacher staffing levels, even though its own FOIA report to its Board of Education acknowledged the request and stated that information will be provided, and it also failed to answer three Public Access Bureau inquiries, violating Section 3(d).',
      proposition: 'A body that acknowledges a request in its own board report and still never responds violates Section 3(d).',
      letterText: 'In Binding Opinion 23-001 (2023), the Counselor held that Proviso Township High School District 209 violated Section 3(d) by never responding to a FOIA request that its own board FOIA report had acknowledged with a statement that information will be provided.'
    },
    {
      id: '23-002', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-002 (2023)',
      side: 'agency',
      keys: { what: ['partial'], exemption: '(f)', topics: ['factual'] },
      holding: 'The Illinois Mathematics and Science Academy properly withheld the written free response answers to an employee survey under Section 7(1)(f). IMSA demonstrated that the responses to survey questions soliciting opinions were used in the pre-decisional, deliberative process of evaluating the school principal, and sustained its burden of proving by clear and convincing evidence that the records are pre-decisional, deliberative intra-agency communications exempt under Section 7(1)(f).',
      proposition: 'A requester loses where the records are opinions that the body actually used in a pre-decisional deliberative process, such as survey responses gathered to evaluate an official: Section 7(1)(f) protects them, unlike purely factual material.',
      warningText: 'Warning: in Binding Opinion 23-002 (2023), the Counselor upheld withholding employee survey responses under Section 7(1)(f) because the body proved the opinion responses were used in the deliberative process of evaluating its principal.'
    },
    {
      id: '23-006', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-006 (2023)',
      keys: { what: ['silence', 'extended'] },
      holding: 'The Chicago Public Library violated Section 3(d). On December 14, 2022, it extended its time to respond to a December 13, 2022 request by five business days and stated it would respond by December 27, 2022, then gave no substantive response within the extended period or afterward. A March 3, 2023 email saying the Library would expand its search and respond as soon as possible was not a response, and the requester never agreed in writing to a further extension.',
      proposition: 'A promise to respond as soon as possible, made months after a Section 3(e) extension has run, is not a response, and further time requires the requester written agreement.',
      letterText: 'In Binding Opinion 23-006 (2023), the Counselor held that the Chicago Public Library violated Section 3(d) by failing to respond within the five business day extension it had taken, and that its later statement that it would respond as soon as possible was not a response to the request.'
    },
    {
      id: '23-007', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-007 (2023)',
      keys: { what: ['burdensome'] },
      holding: 'An unduly burdensome denial of a categorical request was improper.',
      proposition: 'Categorical form alone does not make a request unduly burdensome.',
      letterText: 'In Binding Opinion 23-007 (2023), the Counselor held that an unduly burdensome denial of a categorical request was improper.'
    },
    {
      id: '23-008', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-008 (2023)',
      keys: { what: ['commercial'] },
      holding: 'The only binding opinion deciding a commercial purpose determination. Commercial purpose under Section 2(c-10) means the use of public records for sale, resale, or solicitation or advertisement for sales or services, and the question on review under Section 9.5(b) is whether the facts support that use. The body pointed to no facts of commercial use and the designation was set aside. The fees in Section 6(f) apply only to requests for a commercial purpose.',
      proposition: 'A commercial label needs facts of sale, resale, or solicitation use; Section 6(f) hourly fees follow the label and cannot prove it.',
      letterText: 'In Binding Opinion 23-008 (2023), the Counselor held that commercial purpose, under Section 2(c-10), means the use of public records for sale, resale, or solicitation or advertisement for sales or services, that the question on review is whether the facts support that use, and that Section 6(f) hourly fees apply only to requests for a commercial purpose.'
    },
    {
      id: '23-009', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-009 (2023)',
      keys: { exemption: '(c)' },
      holding: 'Police reports concerning a public employee who was arrested and charged with crimes against a minor are not exempt in their entireties under Section 7(1)(c).',
      proposition: 'Whole report withholding under the privacy exemption fails; the exemption is tested portion by portion.',
      letterText: 'In Binding Opinion 23-009 (2023), the Counselor held that police reports concerning a public employee who was arrested and charged with crimes against a minor are not exempt in their entireties under Section 7(1)(c).'
    },
    {
      id: '23-010', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-010 (2023)',
      side: 'agency',
      keys: { what: ['denied'], exemption: '7.5(bb)', topics: ['names'] },
      holding: 'The Village of La Grange properly withheld police reports concerning fights involving high school students. Under Section 7.5(bb) of FOIA, law enforcement records relating to a minor who has been investigated, arrested, or taken into custody are confidential under the Juvenile Court Act and exempt in their entireties. Because none of the withheld reports solely concerned the adult arrestee, no part of any report could be disclosed to an unauthorized party, and the public interest in disclosure plays no part in the Section 7.5(bb) analysis. The Village complied with Section 2.15 by disclosing the adult arrestee arrest information sheet, arrest card, and mugshot report.',
      proposition: 'A requester loses on any police report that relates to a minor investigated, arrested, or taken into custody, even a report that also concerns an adult: the report is withheld whole, redaction is not an option, and public interest arguments do not apply.',
      warningText: 'Warning: in Binding Opinion 23-010 (2023), the Counselor held that police reports relating to a minor are exempt in their entireties under Section 7.5(bb), including the parts of a report that concern an adult, and that the public interest in disclosure does not change that result.'
    },
    {
      id: '23-011', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-011 (2023)',
      keys: { what: ['silence', 'extended'] },
      holding: 'Proviso Township High School District 209 did not respond within five business days to a March 15, 2023 request for records of legal and other settlements, by complying, extending its time under Section 3(e), or denying the request in writing. A District letter dated April 19, 2023, more than a month after the request, said the District was extending its time to respond and would do so by April 30, 2023, but no response ever came, through months of Public Access Bureau letters, emails, and calls and a change of FOIA officer. The District violated Section 3(d), and it was precluded from treating the request as unduly burdensome or imposing copying fees.',
      proposition: 'An extension notice sent weeks after the response deadline, followed by silence past the date it promises, does not satisfy Section 3(d).',
      letterText: 'In Binding Opinion 23-011 (2023), the Counselor held that a school district violated Section 3(d) when it gave no response within five business days of a FOIA request and then, after a letter more than a month later promising a response by April 30, 2023, never responded at all.'
    },
    {
      id: '23-012', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-012 (2023)',
      keys: { what: ['silence'] },
      holding: 'The City of Chicago Department of Transportation violated Section 3(d) by never responding to an April 25, 2023 request for specified email metadata from January 1 to April 24, 2023, a request whose receipt its FOIA portal confirmed. The department also did not answer either inquiry the Public Access Bureau sent, on June 1 and June 16, 2023, and the requester confirmed on August 29, 2023 that he still had received nothing.',
      proposition: 'Portal confirmation of receipt followed by silence toward the requester and the Counselor alike is a Section 3(d) violation.',
      letterText: 'In Binding Opinion 23-012 (2023), the Counselor held that the City of Chicago Department of Transportation violated Section 3(d) by failing to respond to a FOIA request whose receipt its portal had confirmed, and by failing to answer two inquiries from the Public Access Bureau about it.'
    },
    {
      id: '23-015', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-015 (2023)',
      keys: { exemption: '(g)' },
      holding: 'A non-disclosure agreement concerning a planned commercial development project that had been publicly announced is not exempt under Section 7(1)(g).',
      proposition: 'A body cannot claim trade secret protection for a deal it has already announced.',
      letterText: 'In Binding Opinion 23-015 (2023), the Counselor held that a non-disclosure agreement concerning a planned commercial development project that had been publicly announced is not exempt under Section 7(1)(g).'
    },
    {
      id: '23-017', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-017 (2023)',
      keys: { what: ['silence'] },
      holding: 'The City of Harvey violated Section 3(d) by never responding to an August 31, 2023 request for records of billings by two named law firms and of property sought through the Cook County No Cash Bid Program. The City Clerk stamped the request received that day at 2:22 p.m., and the City then answered neither the requester nor the letters the Public Access Bureau sent on October 10 and October 27, 2023, and its FOIA Officer could not be reached by telephone on November 16, 2023.',
      proposition: 'A receipt stamp proves the body had the request; silence after a stamped receipt violates Section 3(d).',
      letterText: 'In Binding Opinion 23-017 (2023), the Counselor held that the City of Harvey violated Section 3(d) by failing to respond to a FOIA request that its City Clerk had stamped as received, and by failing to answer two letters from the Public Access Bureau about it.'
    },
    {
      id: '24-001', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-001 (2024)',
      keys: { what: ['denied'] },
      holding: 'A township violated FOIA by withholding a settlement agreement responsive to a request.',
      proposition: 'Settlement agreements are public records subject to disclosure.',
      letterText: 'In Binding Opinion 24-001 (2024), the Counselor held that a township violated FOIA by withholding a settlement agreement responsive to a request.'
    },
    {
      id: '24-002', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-002 (2024)',
      keys: { what: ['silence'] },
      holding: 'The Village of Dolton did not respond within five business days to a November 29, 2023 request for records of payments to Mayor Tiffany Henyard, the lease for her village vehicle, and village credit card statements, and it ignored three Public Access Bureau inquiries. On January 30, 2024 it emailed the requester a letter dated January 17, 2024 stating that five pages of records with redactions were attached, but no records were attached, and the Village never provided the records or any other substantive response, violating Section 3(d).',
      proposition: 'A late letter that says records are attached when nothing is attached is not a substantive response under Section 3(d).',
      letterText: 'In Binding Opinion 24-002 (2024), the Counselor held that the Village of Dolton violated Section 3(d) by failing to respond to a FOIA request within the statutory period and by later sending a letter that claimed records were attached when no records were attached to it.'
    },
    {
      id: '24-004', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-004 (2024)',
      keys: { what: ['silence', 'extended'] },
      holding: 'The Chicago Transit Authority extended its time to respond by five business days under Section 3(e)(vii) on December 19, 2023, to a December 12, 2023 request for the public schedule and calendar of its President, but it never complied with the request, denied it in writing, or reached a written agreement with the requester for a longer extension. In February 2024 it told the Public Access Bureau only that it planned to respond as soon as possible, and no response had issued when the opinion issued on March 15, 2024. CTA violated Section 3(d), and it was precluded from treating the request as unduly burdensome or imposing copying fees.',
      proposition: 'A proper five business day extension followed by open ended delay violates Section 3(d); any further extension needs a written agreement with the requester.',
      letterText: 'In Binding Opinion 24-004 (2024), the Counselor held that a transit authority that extended its response time by five business days under Section 3(e) and then never responded, without a written agreement with the requester for a longer extension, violated Section 3(d).'
    },
    {
      id: '24-005', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-005 (2024)',
      keys: { exemption: '(n)' },
      holding: 'The Macon County Sheriff office violated FOIA by withholding video footage from an animal control facility under Section 7(1)(n). The footage was a public record because it pertained to the transaction of public business and was received and used in an investigation, and the office did not establish that it related to an adjudication of an employee disciplinary case; the footage was investigatory material that predated and existed independently of any adjudication that may ultimately have occurred.',
      proposition: 'Material that predates and exists independently of an employee disciplinary adjudication is not exempt under Section 7(1)(n).',
      letterText: 'In Binding Opinion 24-005 (2024), the Counselor held that video footage was not exempt under Section 7(1)(n), because the footage was investigatory material that predated and existed independently of any adjudication of an employee disciplinary case that may ultimately have occurred.'
    },
    {
      id: '24-006', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-006 (2024)',
      keys: { what: ['denied'], exemption: '(c)' },
      holding: 'A county sheriff office violated FOIA by denying in its entirety a request for police reports concerning a missing person whose remains were later found, asserting Section 7(1)(c) and, on review, Sections 7(1)(d)(i) and 7(1)(d)(vii). Surviving family members privacy interests protect graphic or vivid records depicting a death, but the disappearance investigation report contained no such content, details of how the sheriff office handled the incident bear on the public duties of its employees, and the significant public interest in the disappearance and death outweighed the office\'s conclusory privacy claims. The office\'s explanation that it was awaiting forensic anthropology results did not demonstrate how disclosure of the report on the discovery of the body would interfere with pending law enforcement proceedings under Section 7(1)(d)(i) or obstruct an ongoing criminal investigation under Section 7(1)(d)(vii).',
      proposition: 'Conclusory assertions of family privacy or of a pending investigation do not carry the clear and convincing burden for withholding police reports in their entirety.',
      letterText: 'In Binding Opinion 24-006 (2024), the Counselor held that a sheriff office improperly denied police reports in their entirety under Sections 7(1)(c), 7(1)(d)(i), and 7(1)(d)(vii), because the reports contained no graphic death imagery of the kind family privacy protects, the public interest in the disappearance and death outweighed the conclusory privacy claims, and merely awaiting forensic results does not show that disclosure would interfere with proceedings or obstruct an investigation.'
    },
    {
      id: '24-008', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-008 (2024)',
      keys: { what: ['partial'], exemption: '(v)' },
      holding: 'The Chicago Housing Authority violated FOIA by redacting portions of the street addresses of its vacant Scattered Site properties under Section 7(1)(v). Under the plain language of Section 7(1)(v), a record must meet the threshold requirement of consisting of or depicting a vulnerability assessment, security measure, or response policy or plan; the street addresses are pieces of data that do not consist of or depict any of those things, and Section 7(1)(v) does not authorize a body to redact records simply because it characterizes the redaction itself as a security measure.',
      proposition: 'Section 7(1)(v) reaches only records that themselves are or depict vulnerability assessments, security measures, or response policies or plans; ordinary data is not exempt because withholding it is called a security measure.',
      letterText: 'In Binding Opinion 24-008 (2024), the Counselor held that the Chicago Housing Authority improperly redacted portions of street addresses under Section 7(1)(v), because the addresses do not consist of or depict vulnerability assessments, security measures, or response policies or plans, and the exemption does not authorize redactions merely because a body characterizes the act of redacting as a security measure.'
    },
    {
      id: '24-009', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-009 (2024)',
      keys: { what: ['silence'] },
      holding: 'The Village of Lyons violated Section 3(d) by failing to respond to an April 12, 2024 request for records concerning a named individual and Village Police Department employees. The Village did not extend its response time or reach a written agreement for an extension. Its only communication was a June 13, 2024 email to the Public Access Bureau stating that its attorneys were assisting with the request, with no indication of when it would respond, and it did not answer the Bureau follow up emails of June 17 and June 24, 2024.',
      proposition: 'Telling the Counselor that attorneys are assisting, without any response date, is not a response to the requester under Section 3(d).',
      letterText: 'In Binding Opinion 24-009 (2024), the Counselor held that the Village of Lyons violated Section 3(d) by failing to respond to a FOIA request, where its only communication was a statement to the Public Access Bureau that its attorneys were assisting with the request and no response to the requester followed.'
    },
    {
      id: '24-011', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-011 (2024)',
      keys: { exemption: '(d)(i)' },
      holding: 'A police department violated the Act by withholding all records responsive to a request under Section 7(1)(d)(i). The body must prove how disclosure of all of the records withheld would interfere with a pending law enforcement investigation.',
      proposition: 'A blanket Section 7(1)(d)(i) claim over every record withheld fails without a record by record showing of interference.',
      letterText: 'In Binding Opinion 24-011 (2024), the Counselor held that a police department violated the Act by withholding all records responsive to a request under Section 7(1)(d)(i), because the body must prove how disclosure of all of the records withheld would interfere with a pending law enforcement investigation.'
    },
    {
      id: '24-012', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-012 (2024)',
      side: 'agency',
      keys: { what: ['partial'], exemption: '(b)', topics: ['names'] },
      holding: 'The Central Illinois Regional Dispatch Center properly redacted the home and personal telephone numbers of witnesses to a traffic crash from 911 call recordings. Home and personal telephone numbers are private information under Section 2(c-5), exempt under Section 7(1)(b), and the definition contains no exception for them; no provision of FOIA, another law, or a court order required their disclosure. The command in Section 7(1)(d)(iv) that the identities of witnesses to traffic crashes be provided does not extend to their home or personal telephone numbers.',
      proposition: 'A requester loses a demand for home or personal telephone numbers, including the numbers of traffic crash witnesses whose identities must be provided: the numbers are categorically private information under Sections 2(c-5) and 7(1)(b).',
      warningText: 'Warning: in Binding Opinion 24-012 (2024), the Counselor held that home and personal telephone numbers are private information exempt under Section 7(1)(b), and that even the rule requiring disclosure of the identities of traffic crash witnesses does not reach their telephone numbers.'
    },
    {
      id: '24-014', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-014 (2024)',
      keys: { what: ['burdensome'] },
      holding: 'The St. Clair County States Attorney office violated FOIA by failing to conduct a reasonable search for responsive records and by improperly denying the request. A public body must perform a reasonable search and bears the burden of demonstrating that its search was reasonable. The office also did not meet the procedural prerequisites of Section 3(g), including first extending to the requester an opportunity to confer in an attempt to reduce the request to manageable proportions, and did not demonstrate that it otherwise properly denied the request under Section 3(g) or for any other reason.',
      proposition: 'The body bears the burden of proving its search was reasonable, and a Section 3(g) denial fails without the procedural prerequisites, including an opportunity to confer.',
      letterText: 'In Binding Opinion 24-014 (2024), the Counselor held that a public body must perform a reasonable search for responsive records and bears the burden of demonstrating that its search was reasonable, and that the body in that case also failed to meet the procedural prerequisites of Section 3(g), including first extending to the requester an opportunity to confer in an attempt to reduce the request to manageable proportions.'
    },
    {
      id: '24-015', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-015 (2024)',
      keys: { what: ['silence'] },
      holding: 'The Illinois Municipal Retirement Fund violated Section 3(d) by never responding to an October 28, 2024 request for information about FOIA requests submitted to the Fund since December 13, 2022, including request numbers, dates, descriptions, statuses, and closure dates. The Fund also answered none of the contacts from the Public Access Bureau: two sends on November 8, 2024, a voicemail on November 20, 2024, and a further letter on November 27, 2024.',
      proposition: 'Silence is a Section 3(d) violation even where the records sought are basic information about requests the body itself received, and even after four separate contacts from the Counselor.',
      letterText: 'In Binding Opinion 24-015 (2024), the Counselor held that the Illinois Municipal Retirement Fund violated Section 3(d) by failing to respond in any way to a FOIA request for information about the FOIA requests it had received since December 13, 2022.'
    },
    {
      id: '24-016', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-016 (2024)',
      keys: { exemption: '(c)' },
      holding: 'A city commission violated FOIA by improperly denying a request for a vote of no confidence letter, where privacy and related bases had been asserted for withholding it.',
      proposition: 'An internal no confidence statement about leadership is a record about the government.',
      letterText: 'In Binding Opinion 24-016 (2024), the Counselor held that a city commission violated FOIA by improperly denying a request for a vote of no confidence letter.'
    },
    {
      id: '25-001', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-001 (2025)',
      keys: { what: ['fee'] },
      holding: 'A county housing authority violated Section 6(a) by producing budget workbooks as password protected locked Excel files when the requester had asked for unlocked versions, because a body must furnish records in the electronic format the requester specifies when it is feasible to do so.',
      proposition: 'Producing records in a locked format the requester did not ask for is not compliance.',
      letterText: 'In Binding Opinion 25-001 (2025), the Counselor held that a housing authority violated Section 6(a) of FOIA by producing budget workbooks as password protected locked Excel files when the requester had asked for unlocked versions.'
    },
    {
      id: '25-002', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-002 (2025)',
      keys: { exemption: '(d)(i)', records: 'resignation|termination|personnel' },
      holding: 'A police department improperly denied a request where it had withheld records under Sections 7(1)(d)(i), 7(1)(d)(ii), and 7(1)(d)(iii), together with Section 9.2 of the Illinois Police Training Act.',
      proposition: 'Resignation and termination records are not swept into the law enforcement exemptions by citation alone.',
      letterText: 'In Binding Opinion 25-002 (2025), the Counselor held that a police department improperly denied a request where it had withheld records under Sections 7(1)(d)(i), 7(1)(d)(ii), and 7(1)(d)(iii), together with Section 9.2 of the Illinois Police Training Act.'
    },
    {
      id: '25-003', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-003 (2025)',
      keys: { what: ['silence'] },
      holding: 'The Chicago Transit Authority never complied with, denied, or properly extended a January 4, 2025 request for records about its contract with Action K-9 Security, Inc. and its security canines. Its only word to the requester was a January 6, 2025 email saying it was still working on the request and would respond as soon as possible, and it did not answer the Public Access Bureau inquiry or follow up email, violating Section 3(d).',
      proposition: 'An email saying the body is still working on a request, with no extension agreement and no response, violates Section 3(d) once the statutory period passes.',
      letterText: 'In Binding Opinion 25-003 (2025), the Counselor held that the Chicago Transit Authority violated Section 3(d) because telling a requester it was still working on a request is not a response, and the Authority never provided the records, denied the request in writing, or reached a written agreement to extend the time for responding.'
    },
    {
      id: '25-004', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-004 (2025)',
      keys: { exemption: '(n)' },
      holding: 'Evidentiary records obtained during an investigation are not exempt under Section 7(1)(n) as records relating to an adjudication, in an opinion concerning a video of a former deputy chief DUI arrest that was created before any disciplinary proceeding.',
      proposition: 'A record made before any adjudication exists is not an adjudicatory record.',
      letterText: 'In Binding Opinion 25-004 (2025), the Counselor held that evidentiary records obtained during an investigation are not exempt under Section 7(1)(n) as records relating to an adjudication.'
    },
    {
      id: '25-005', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-005 (2025)',
      keys: { what: ['silence'] },
      holding: 'The Village of Lynwood violated Section 3(d) by failing to respond in any way to a request for records concerning the Mayor salary, payroll, budget, and Board minutes. The request was emailed after business hours on March 19, 2025, so receipt was March 20, 2025 for response purposes. The Village also never answered the Public Access Bureau inquiries of April 15, April 28, and May 1, 2025, the last of which warned that a binding opinion concluding the Village violated FOIA could issue.',
      proposition: 'Total silence after repeated Counselor inquiries, including a warning that a binding opinion may issue, violates Section 3(d).',
      letterText: 'In Binding Opinion 25-005 (2025), the Counselor held that the Village of Lynwood violated Section 3(d) by failing to respond to a FOIA request at all and by failing to answer any of the Public Access Bureau inquiries about it.'
    },
    {
      id: '25-006', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-006 (2025)',
      keys: { what: ['denied'], exemption: '(m)' },
      holding: 'The City of Chicago Department of Finance improperly withheld a document concerning the settlement of a class action lawsuit under Section 7(1)(m) as an attorney-client communication. The record does not show the alderman seeking legal advice or a City attorney rendering legal advice; the City attorney represented the City, which had been dismissed from the case, while the alderman was represented by his own counsel, and the Department did not establish an attorney-client relationship between the City and the alderman in connection with the record. The record also relates to the City\'s contribution to the settlement, and records relating to the obligation, receipt, and use of public funds are public records under Section 2.5.',
      proposition: 'Section 7(1)(m) requires an actual attorney-client communication; a settlement document signed by an official and a government attorney who represented only the body is not privileged, and public funds records are public under Section 2.5.',
      letterText: 'In Binding Opinion 25-006 (2025), the Counselor held that the City of Chicago Department of Finance improperly withheld a settlement document under Section 7(1)(m), because the record showed no legal advice sought or rendered and no attorney-client relationship between the City and the alderman in connection with it, and the record concerned the use of public funds, which Section 2.5 makes public records.'
    },
    {
      id: '25-008', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-008 (2025)',
      keys: { exemption: '(m)' },
      holding: 'A school district improperly withheld a communication from its former attorney that was an attachment to an email concerning a billing dispute.',
      proposition: 'Attorney involvement in a billing dispute record does not make the whole record privileged.',
      letterText: 'In Binding Opinion 25-008 (2025), the Counselor held that a school district improperly withheld a communication from its former attorney that was an attachment to an email concerning a billing dispute.'
    },
    {
      id: '25-010', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-010 (2025)',
      keys: { exemption: '(c)' },
      holding: 'Records relating to the resignation or termination of a government employee are subject to disclosure.',
      proposition: 'How a public employment ended is a public record.',
      letterText: 'In Binding Opinion 25-010 (2025), the Counselor held that records relating to the resignation or termination of a government employee are subject to disclosure.'
    },
    {
      id: '25-012', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-012 (2025)',
      side: 'agency',
      keys: { what: ['partial'], exemption: '(k)' },
      holding: 'The Will County Land Use Department properly withheld two construction related technical documents under Section 7(1)(k). The documents concerned a proposed private solar facility, and the Department proved by clear and convincing evidence that they are construction related technical documents for a project that will not be constructed or developed in whole or in part with public funds.',
      proposition: 'A requester loses on architects plans, engineers technical submissions, and other construction related technical documents for a project built without public funds: Section 7(1)(k) exempts them without any security showing.',
      warningText: 'Warning: in Binding Opinion 25-012 (2025), the Counselor upheld withholding construction related technical documents for a privately funded project under Section 7(1)(k), which exempts such documents when no public funds are used to construct or develop the project.'
    },
    {
      id: '25-013', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-013 (2025)',
      keys: { what: ['fee'] },
      holding: 'A flat charge to deliver a record by email was an improper fee, because under Section 6(a) the fee for records furnished in an electronic format may not exceed the cost of the storage medium, unless another statute expressly applies paper copy fees to electronic copies.',
      proposition: 'No flat fees for electronic delivery beyond the cost of the medium.',
      letterText: 'In Binding Opinion 25-013 (2025), the Counselor held that a flat charge to deliver a record by email was an improper fee under Section 6(a).'
    },
    {
      id: '25-014', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-014 (2025)',
      keys: { what: ['fee'] },
      holding: 'A charge calculated from the time spent redacting records was improper, and under Section 6(a) the ceiling for records furnished in an electronic format is the actual cost of purchasing a recording medium.',
      proposition: 'Redaction time is not a lawful fee component.',
      letterText: 'In Binding Opinion 25-014 (2025), the Counselor held that a charge calculated from the time spent redacting records was improper under Section 6(a).'
    },
    {
      id: '25-015', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-015 (2025)',
      keys: { what: ['partial'], exemption: '(c)' },
      holding: 'A state attorney office improperly redacted police officer witness questionnaires responsive to a request.',
      proposition: 'Witness questionnaires from officers are not redactable as a class under the privacy exemption.',
      letterText: 'In Binding Opinion 25-015 (2025), the Counselor held that a state attorney office improperly redacted police officer witness questionnaires responsive to a request.'
    },
    {
      id: '25-016', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-016 (2025)',
      keys: { exemption: '(c)' },
      holding: 'A village clerk termination letter is subject to disclosure.',
      proposition: 'A termination letter for a public employee is a public record.',
      letterText: 'In Binding Opinion 25-016 (2025), the Counselor held that a village clerk termination letter is subject to disclosure.'
    },
    {
      id: '26-002', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-002 (2026)',
      keys: { exemption: '(c)' },
      holding: 'A termination letter for an employee who was criminally charged with official misconduct is subject to disclosure.',
      proposition: 'A termination tied to official misconduct charges is a record about the government.',
      letterText: 'In Binding Opinion 26-002 (2026), the Counselor held that a termination letter for an employee who was criminally charged with official misconduct is subject to disclosure.'
    },
    {
      id: '26-006', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-006 (2026)',
      keys: { exemption: '(c)' },
      holding: 'A police department improperly withheld police reports documenting an arrest in their entirety under Section 7(1)(c). Section 2.15(a) specifically requires disclosure of basic information concerning arrests, and that specific requirement prevails over the general provisions of Section 7(1)(c). Redaction of the exempt identifying information of the victim, witnesses, and other third parties, and of references to children, sufficiently protects the privacy interests; otherwise the public interest in disclosure of information concerning the investigation and arrest outweighs the limited and qualified right to privacy of the arrestee.',
      proposition: 'Arrest records cannot be withheld whole under Section 7(1)(c); Section 2.15(a) arrest information must be disclosed, and privacy is protected by redaction, not by withholding the whole record.',
      letterText: 'In Binding Opinion 26-006 (2026), the Counselor held that a police department improperly withheld records documenting an arrest in their entirety under Section 7(1)(c), because Section 2.15(a) specifically requires disclosure of basic information concerning arrests and prevails over the general provisions of Section 7(1)(c), and because redaction of exempt identifying information sufficiently protects the privacy interests at stake.'
    },
    {
      id: '26-008', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-008 (2026)',
      keys: { what: ['silence'] },
      holding: 'The Village of Sherrard never responded to either of two FOIA requests submitted on April 20, 2026, one for meeting agendas and minutes and one for records on mold remediation at the Village Hall, and it also failed to answer two Public Access Bureau inquiries, violating Section 3(d).',
      proposition: 'Two requests met with complete silence, including silence toward the Counselor, violate Section 3(d).',
      letterText: 'In Binding Opinion 26-008 (2026), the Counselor held that the Village of Sherrard violated Section 3(d) by failing to respond to either of two FOIA requests within five business days and by failing to answer the Public Access Bureau inquiries about them.'
    },
    {
      id: '26-009', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-009 (2026)',
      side: 'agency',
      keys: { what: ['denied'], exemption: '(x)' },
      holding: 'The City of Chicago Department of Water Management properly denied a request for records detailing the exact locations of all surface water drainage infrastructure for a specified area of the City. The withheld atlases and GIS mapping data detail the locations of sewers, storm mains, and access points. Section 7(1)(x) exempts maps and other records regarding the location or security of generation, transmission, distribution, storage, gathering, treatment, or switching facilities owned by a utility; the Department is a public utility and its surface water drainage infrastructure constitutes gathering facilities; and a body withholding records under Section 7(1)(x) is not required to prove that the records pertain to the security of those facilities or that disclosure would jeopardize security.',
      proposition: 'A requester loses a request for the exact locations of a utility water, sewer, or drainage infrastructure: Section 7(1)(x) exempts location records as such, and the body need not prove any security harm from disclosure.',
      warningText: 'Warning: in Binding Opinion 26-009 (2026), the Counselor held that maps and data showing the locations of a utility gathering facilities are exempt under Section 7(1)(x), and that the body does not have to prove disclosure would jeopardize security.'
    },
    {
      id: '26-010', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-010 (2026)',
      keys: { exemption: '(m)' },
      holding: 'A communication exchanged with a third party does not become privileged because it was subsequently sent to an attorney.',
      proposition: 'Privilege cannot be created after the fact by copying counsel.',
      letterText: 'In Binding Opinion 26-010 (2026), the Counselor held that a communication exchanged with a third party does not become privileged because it was subsequently sent to an attorney.'
    },
    {
      id: '26-011', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-011 (2026)',
      keys: { exemption: '(b)' },
      holding: 'Reports of confining jail inmates to restraint chairs are not exempt under Section 7(1)(b), Section 7(1)(c), or Section 7(1)(b-5).',
      proposition: 'Records of what a jail does to the people in it are records about the government.',
      letterText: 'In Binding Opinion 26-011 (2026), the Counselor held that reports of confining jail inmates to restraint chairs are not exempt under Section 7(1)(b), Section 7(1)(c), or Section 7(1)(b-5).'
    },
    {
      id: '26-012', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-012 (2026)',
      keys: { what: ['silence', 'extended'] },
      holding: 'The Chicago Police Department properly extended its time to respond to a July 2, 2026 request for emails and electronic communications concerning the requester by five business days under Section 3(e), then asked for seven more working days and on July 31, 2026 stated it would complete its response on or before August 7, 2026, but it never complied with the request or denied it in writing, and it did not answer the Public Access Bureau inquiry letters. CPD violated Section 3(d), and it was precluded from treating the request as unduly burdensome or imposing copying fees.',
      proposition: 'A body that sets its own new response date after a Section 3(e) extension and then misses that date too, with no production and no written denial, violates Section 3(d).',
      letterText: 'In Binding Opinion 26-012 (2026), the Counselor held that a police department that extended its response time under Section 3(e), then stated it would complete its response by August 7, 2026, but never produced the records or denied the request in writing, violated Section 3(d).'
    },
    {
      id: '2022-PAC-69962', kind: 'determination', year: 2024,
      cite: 'Determination in Request for Review 2022 PAC 69962 (2024)',
      keys: { topics: ['segregability'] },
      holding: 'Reviewing a withheld police background check report portion by portion, the Counselor office held that the strictly factual information in it had been improperly withheld under Section 7(1)(f), held that the body had not demonstrated by clear and convincing evidence that other portions were exempt under Section 7(1)(a), and directed disclosure of the remaining information.',
      proposition: 'Withheld records are tested portion by portion; what the body cannot prove exempt must be produced.',
      letterText: 'In its determination in Request for Review 2022 PAC 69962 (2024), the Counselor office reviewed a withheld report portion by portion, held that the strictly factual information in it had been improperly withheld, held that the body had not demonstrated by clear and convincing evidence that other portions were exempt, and directed disclosure of the remaining information.'
    }
  ];
  if (typeof window !== 'undefined') window.AtlasGatePacDecisions = DECISIONS;
  if (typeof globalThis !== 'undefined') globalThis.AtlasGatePacDecisions = DECISIONS;
  if (typeof module !== 'undefined' && module.exports) module.exports = DECISIONS;
})();
