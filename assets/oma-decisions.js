/* Atlas Gate Publishing: OMA decisions library, version one, December 10, 2026.
   The verified Public Access Counselor decisions under the Illinois Open
   Meetings Act that the Open Meetings Act track of the Request for Review
   builder (assets/request-builder-oma.js) can cite. This file is data only.
   The builder loads it from this repository at run time; there is no
   external service and no separate lookup. Updating the library is a
   commit to this repository.

   Provenance: 59 entries, one for each Public Access Counselor binding
   opinion under the Open Meetings Act, 5 ILCS 120, that found a violation
   or directed corrective action a complainant can cite. Every entry was
   verified against the opinion itself, in the opinion PDF held in the
   FOIA library (02-pac-binding-opinions/opinions-pdf/), read from its text
   layer where the PDF carries one and from rendered pages where it is a
   scan, before the entry was written. No decision is entered here from
   memory, and no entry states a holding broader than the decision states.
   Where an opinion found a violation on one point and no violation on
   another, the holding states both and the proposition uses only the
   violation. Three of the 62 Open Meetings Act binding opinions (13-010,
   14-003, and 21-011) found no violation on any point; they are not in
   this file. They belong to the defense library, whose entries the
   builder uses only to warn a reader, never to support a letter.

   Entry fields: id (the citation the letter uses), kind, year, cite,
   keys (track: always oma, so the two tracks never mix; what: the meeting
   wrongs the decision matches, one or more of closed-session-discussion,
   closed-session-final-action, agenda-final-action, public-comment,
   public-recital, private-meeting, notice-minutes-recording,
   access-convenience, subsidiary-body; exception: the Section 2(c) closed
   session exception fragment the body cited, matched against the
   exception the reader enters; topics: closed-session, final-action,
   agenda, public-comment, recital, minutes, recording, remote-meeting,
   access, notice, private-meeting, subsidiary-body), holding (the
   decision in plain words), proposition (what it supports in a letter),
   and letterText (the sentence the builder slots into a generated
   letter). */
(function () {
  var DECISIONS = [
    {
      id: '12-008', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-008 (2012)',
      keys: { track: 'oma', what: ['access-convenience'], topics: ['access'] },
      holding: 'The Whiteside District 115 Board failed to comply fully with section 2.01 of OMA by holding its December 21, 2011, special meeting at the private residence of the superintendent, a location that was not convenient and open to the public, even though the District gave the required notice of the meeting. The Counselor expressly did not decide whether holding the meeting outside the territorial boundaries of the District violated OMA.',
      proposition: 'A meeting held at a private residence is not convenient and open to the public under section 2.01, even when the public body gave proper notice of the meeting.',
      letterText: 'In Binding Opinion 12-008 (2012), the Counselor held that a school board failed to comply with section 2.01 of OMA by holding a special meeting at the private residence of the superintendent, which as a matter of law was not a location convenient and open to the public.'
    },
    {
      id: '12-010', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-010 (2012)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['recording'] },
      holding: 'The Lake County Board of Review violated section 2.05 of OMA on January 4, 2012, by refusing to allow a member of the public to audio record an open meeting because he had not notified the Clerk in advance of his intention to record. The Counselor held that the advance notice rule was not a reasonable rule governing the right to record, because the Board gave no evidence that it was reasonably necessary to protect the integrity of its meetings or the safety of those attending, and that future application of the rule would also violate section 2.05. The Board was directed to revise its rules and to conduct its future meetings in full compliance with OMA.',
      proposition: 'A public body bears the burden of showing that a rule restraining the right to record an open meeting is reasonable, and a rule requiring advance notice of an intent to record is not reasonable without evidence that it is needed to protect the meeting or the safety of attendees.',
      letterText: 'In Binding Opinion 12-010 (2012), the Counselor held that a county board of review violated section 2.05 of OMA by refusing to let a member of the public audio record an open meeting for lack of advance notice to the clerk, because the board showed no evidence that its advance notice rule was reasonably necessary to protect the integrity of the meeting or the safety of attendees.'
    },
    {
      id: '12-011', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-011 (2012)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(1)' },
      holding: 'The personnel and finance committees of the Village of Swansea Board of Trustees violated section 2(a) of OMA by discussing general budgetary matters in five closed sessions held under section 2(c)(1) in February, March, and April 2012, because those matters were outside the scope of the section 2(c)(1) exception. The Village was directed to release the portions of the closed session minutes that detail the discussions that were outside the scope of section 2(c)(1), with redactions allowed for discussions that were properly closed.',
      proposition: 'General budgetary matters are outside the scope of the section 2(c)(1) personnel exception and may not be discussed in a closed session held under that exception.',
      letterText: 'In Binding Opinion 12-011 (2012), the Counselor held that village board committees violated section 2(a) of OMA by discussing general budgetary matters in closed sessions held under section 2(c)(1), and directed the village to release the portions of the closed session minutes detailing the discussions that fell outside the scope of that exception.'
    },
    {
      id: '12-013', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-013 (2012)',
      keys: { track: 'oma', what: ['closed-session-discussion', 'closed-session-final-action', 'notice-minutes-recording'], topics: ['closed-session', 'recording'], exception: '(c)(11)' },
      holding: 'The Finance Committee of the Washington County Board violated OMA on June 25, 2012, by discussing a proposed ordinance and hosting agreement for a coal ash landfill in a closed session held under section 2(c)(11), because the matter did not concern probable or imminent litigation within the scope of that exception. The Committee also violated section 2(c)(11) by failing to publicly recite and record in the closed session minutes its basis for finding litigation probable or imminent, violated section 2.06(a) by failing to make a verbatim recording of the closed session, and took final action in closed session by reaching an informal consensus not to oppose the ordinance and agreement. The Committee was directed to release the portions of the closed session minutes pertaining to the proposed ordinance, to record all future closed session discussions, and to conduct its future meetings in full compliance with OMA.',
      proposition: 'A consensus reached in closed session, even informally, is a final action, and a topic that does not concern probable or imminent litigation may not be discussed in a session closed under section 2(c)(11).',
      letterText: 'In Binding Opinion 12-013 (2012), the Counselor held that a county board finance committee violated OMA by discussing a proposed landfill ordinance in a closed session held under section 2(c)(11) that did not concern probable or imminent litigation, by failing to record its basis for the finding and to make a verbatim recording of the session, and by reaching a consensus in closed session that amounted to final action.'
    },
    {
      id: '13-002', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-002 (2013)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Chicago Park District Board of Commissioners violated section 2.02(c) of OMA at its January 16, 2013, meeting by taking final action to increase admission fees to the Art Institute of Chicago and the Museum of Science and Industry under a generic agenda item that did not generally or specifically reference fee increases. The Board was directed to reconsider the action at a properly noticed meeting whose agenda specifically references the subject of the fee increases.',
      proposition: 'A public body may not take final action on a matter that the posted agenda does not reference, generally or specifically, as a subject of final action.',
      letterText: 'In Binding Opinion 13-002 (2013), the Counselor held that a park district board violated section 2.02(c) of OMA by taking final action to raise admission fees when the posted agenda did not reference fee increases, and directed the board to reconsider the action at a meeting whose agenda specifically references the subject.'
    },
    {
      id: '13-003', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-003 (2013)',
      keys: { track: 'oma', what: ['closed-session-final-action'], topics: ['closed-session', 'final-action'] },
      holding: 'The Western Illinois University Board of Trustees violated section 2(e) of OMA on January 15, 2013, by voting in closed session to terminate the employment of a tenured faculty member. The Board was directed to place the termination on the agenda of its next available meeting, address it in open session, and give the public an adequate explanation of the nature of the action before any vote, if termination was still sought.',
      proposition: 'No final action, including a vote to terminate an employee, may be taken in a closed session; the vote must be taken in open session after the public is informed of the nature of the action.',
      letterText: 'In Binding Opinion 13-003 (2013), the Counselor held that a university board violated section 2(e) of OMA by voting in closed session to terminate a tenured faculty member, and directed the board to address the termination in open session with an adequate explanation before any vote.'
    },
    {
      id: '13-006', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-006 (2013)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['final-action'] },
      holding: 'The Edgar County Airport Advisory Board violated section 2(e) of OMA on February 12, 2013, by using secret ballots to select a candidate to recommend to the County Board to fill a vacancy on the Advisory Board. The members did not disclose how they individually voted and the Board made no record of how each member voted. The Board was directed to conduct an open vote that informs the public of the vote of each member before taking final action on any matter properly listed on its agenda.',
      proposition: 'Final action may not be taken by secret ballot; a public body must vote openly so the public can learn how each member voted.',
      letterText: 'In Binding Opinion 13-006 (2013), the Counselor held that an airport advisory board violated section 2(e) of OMA by taking final action by secret ballot to recommend a candidate for a vacancy, without disclosing or recording how each member voted.'
    },
    {
      id: '13-007', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-007 (2013)',
      keys: { track: 'oma', what: ['closed-session-final-action', 'notice-minutes-recording'], topics: ['final-action', 'minutes'], exception: '(c)(1)' },
      holding: 'The Springfield District 186 Board did not violate OMA by discussing a superintendent separation agreement in closed session under section 2(c)(1), but it violated section 2(e) when six members signed the separation agreement during the February 4, 2013, closed session, which was a final action. The Board also violated section 2.06(a) by failing to create and maintain verbatim recordings of three closed sessions and section 2.06(e)(3) by failing to summarize the separation agreement discussions in the minutes of five closed meetings. The Board was directed to compile and release a summary of the February 4, 2013, closed session discussion and to properly record future closed sessions and summarize them in the minutes.',
      proposition: 'Signing an agreement in closed session is a final action that section 2(e) forbids, even where the underlying discussion was properly closed.',
      letterText: 'In Binding Opinion 13-007 (2013), the Counselor held that a school board took final action in violation of section 2(e) of OMA when six members signed a superintendent separation agreement during a closed session, and that the board also violated OMA by failing to make verbatim recordings of closed sessions and to summarize the discussions in the closed session minutes.'
    },
    {
      id: '13-008', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-008 (2013)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['minutes', 'closed-session'], exception: '(c)(11)' },
      holding: 'The New Lenox Public Library District Board properly closed part of its January 21, 2013, meeting under section 2(c)(11) to discuss probable or imminent litigation, and the litigation discussion itself was proper. The Board still violated section 2(c)(11) by failing to record and enter into the closed session minutes an adequate explanation of the basis for its finding that litigation was probable or imminent. The Board was directed to amend the closed session minutes to include an adequate explanation of its reasons for the closure.',
      proposition: 'Even when a closed litigation discussion is proper, the public body must record and enter into the closed session minutes the basis for its finding that litigation is probable or imminent.',
      letterText: 'In Binding Opinion 13-008 (2013), the Counselor held that a library board properly discussed probable or imminent litigation in closed session under section 2(c)(11), but violated that section by failing to record and enter into the closed session minutes an adequate explanation of the basis for finding litigation probable or imminent.'
    },
    {
      id: '13-014', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-014 (2013)',
      keys: { track: 'oma', what: ['access-convenience'], topics: ['access'] },
      holding: 'The Broadlands-Longview Fire Protection District Board violated section 2.01 of OMA by holding its April 16, 2013, special meeting at the office of the Board attorney in Champaign, approximately 26 miles from the District regular meeting place at the fire station in Broadlands, during the morning hours of a weekday. The Counselor held that the location was not convenient and open to the public and may reasonably be presumed to have deterred members of the public from attending; no members of the public attended.',
      proposition: 'Holding a meeting at a location far from the regular meeting place of the public body, at a time and place that may deter attendance, fails the section 2.01 requirement that meetings be held at places that are convenient and open to the public.',
      letterText: 'In Binding Opinion 13-014 (2013), the Counselor held that a fire protection district board violated section 2.01 of OMA by holding a special meeting approximately 26 miles from its regular meeting place, at a location that was not convenient and open to the public.'
    },
    {
      id: '13-016', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-016 (2013)',
      keys: { track: 'oma', what: ['public-recital'], topics: ['recital', 'final-action'] },
      holding: 'The Geneva District 304 Board violated section 2(e) of OMA at its June 24, 2013, open meeting by voting to dismiss an employee identified only as "Employee A". By declining to identify the employee being terminated, the Board failed to adequately inform the public of the nature of the business being conducted, and OMA does not permit a board to withhold the identity of a dismissed employee to avoid embarrassment. The Board was directed to reconsider the action and to precede any new final action with a public recital that includes the name of the employee.',
      proposition: 'Before voting to dismiss an employee, a public body must inform the public of the nature of the action, which includes identifying the employee by name.',
      letterText: 'In Binding Opinion 13-016 (2013), the Counselor held that a school board violated section 2(e) of OMA by voting to dismiss an employee identified only as "Employee A", because declining to name the employee failed to adequately inform the public of the nature of the business being conducted.'
    },
    {
      id: '14-001', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-001 (2014)',
      keys: { track: 'oma', what: ['public-recital'], topics: ['recital', 'final-action'] },
      holding: 'The Springfield District 186 Board violated section 2(e) of OMA when it voted on March 5, 2013, to approve a separation agreement with its former superintendent without adequately informing the public of the business being conducted. Posting the separation agreement on the District website was not a public recital during an open meeting, and the few comments made before the vote did not let the public comprehend the purpose and effect of the action.',
      proposition: 'Posting a document on a website is not a public recital, and a board must give the public enough information at the meeting to comprehend the purpose and effect of the action it is about to take.',
      letterText: 'In Binding Opinion 14-001 (2014), the Counselor held that a school board violated section 2(e) of OMA by voting to approve a superintendent separation agreement without adequately informing the public of the business being conducted, and that posting the agreement on the District website did not count as a public recital during an open meeting.'
    },
    {
      id: '14-009', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-009 (2014)',
      keys: { track: 'oma', what: ['public-comment'], topics: ['public-comment'] },
      holding: 'The Lemont Village Board violated section 2.06(g) of OMA at its April 14, 2014, meeting by requiring a speaker to state her complete home address for the record before addressing the Board. The requirement was not an established and recorded rule, and the Counselor held that such a rule would violate OMA in any event because it is not reasonably related to promoting meeting order or decorum or to ensuring that other speakers have an opportunity to address the public body.',
      proposition: 'A public body may not condition public comment on a speaker stating a complete home address, because that requirement is not reasonably related to meeting order or decorum.',
      letterText: 'In Binding Opinion 14-009 (2014), the Counselor held that a village board violated section 2.06(g) of OMA by requiring a speaker to state her complete home address before addressing the board, a requirement that was not an established and recorded rule and was not reasonably related to meeting order or decorum.'
    },
    {
      id: '14-012', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-012 (2014)',
      keys: { track: 'oma', what: ['public-comment'], topics: ['public-comment'] },
      holding: 'The McLean County Board violated OMA when it barred a speaker from addressing the Board at its June 17, 2014, meeting because he had not submitted a written request to appear at least five working days before the meeting. The Counselor held that the five working day written request rule violates section 2.06(g) because the Board did not show it is reasonably calculated to further a significant governmental interest such as meeting order or decorum, and the Board was directed to amend its public comment rules.',
      proposition: 'A rule that requires a written request five working days before a meeting as a condition of speaking is not a reasonable public comment rule under section 2.06(g).',
      letterText: 'In Binding Opinion 14-012 (2014), the Counselor held that a county board violated section 2.06(g) of OMA by enforcing a rule that barred a speaker who had not submitted a written request to appear at least five working days before the meeting, and directed the board to amend its public comment rules.'
    },
    {
      id: '15-003', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-003 (2015)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(1)' },
      holding: 'The Waubonsee Community College Board of Trustees violated section 2(a) of OMA at its February 4, 2015, special meeting by discussing the general financial condition of the College and other budgetary and fiscal matters in closed session, outside the scope of section 2(c)(1). The Board also violated OMA by discussing the possible sale or lease of College property in closed session, because section 2(c)(5), the second exception it cited, is limited to acquisition of property for the use of the public body and does not apply to disposal of public property.',
      proposition: 'Section 2(c)(1) does not authorize closed discussion of general budgetary and fiscal matters, and section 2(c)(5) does not authorize closed discussion of selling or leasing out public property, because that exception covers acquisition only.',
      letterText: 'In Binding Opinion 15-003 (2015), the Counselor held that a community college board violated OMA by discussing general financial and budgetary matters in closed session outside section 2(c)(1), and by discussing the possible sale or lease of college property under section 2(c)(5), which covers acquisition of property and not its disposal.'
    },
    {
      id: '15-005', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-005 (2015)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session', 'agenda'], exception: '(c)(1)' },
      holding: 'The Village of Blue Mound Board of Trustees violated OMA at its May 4, 2015, regular meeting in three ways: it closed a portion of the meeting without citing a specific section 2 exception and without publicly disclosing and entering that exception into the minutes, as section 2a requires; it discussed the scope and cost of a proposed police services contract with the Sheriff Office in closed session, which section 2(c)(1) does not authorize; and it took final action on that contract without including the general subject matter of the action on the meeting agenda, in violation of section 2.02(c).',
      proposition: 'A public body must cite the specific section 2(c) exception authorizing a closed session and enter it in the minutes, may not discuss a services contract in closed session under section 2(c)(1), and may not take final action on a contract whose general subject matter is not on the agenda.',
      letterText: 'In Binding Opinion 15-005 (2015), the Counselor held that a village board violated OMA by closing a meeting without citing any specific section 2 exception, by discussing a proposed police services contract in closed session outside the scope of section 2(c)(1), and by taking final action on that contract when its general subject matter was not on the meeting agenda.'
    },
    {
      id: '15-007', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-007 (2015)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(2)' },
      holding: 'The Knox County Board Finance Committee violated section 2(a) of OMA at its June 17, 2015, meeting by failing to cite the exceptions it relied on to enter closed session and by discussing a hiring freeze in closed session. Because the County was not engaged in collective bargaining, the hiring freeze was not a collective negotiating matter within the section 2(c)(2) exception. The Committee was directed to disclose the closed session minutes of the meeting, with one sentence identifying a specific employee subject to redaction.',
      proposition: 'A public body must cite the exception it relies on before closing a meeting, and it may discuss a topic in closed session only if the topic falls within the scope of the exception cited.',
      letterText: 'In Binding Opinion 15-007 (2015), the Counselor held that a county finance committee violated OMA by entering closed session without citing the exceptions it relied on and by discussing a hiring freeze that was not a collective negotiating matter under section 2(c)(2).'
    },
    {
      id: '16-007', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-007 (2016)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(11)' },
      holding: 'The Village of Lisle Board of Trustees violated section 2(a) of OMA at its June 6, 2016, meeting in two ways: it closed a portion of the meeting to discuss pending or imminent litigation without recording or entering into the closed session minutes its basis for finding that litigation was probable or imminent, and it discussed the mere possibility that opponents of a bond sale might seek an injunction or other legal action without reasonable grounds to believe a lawsuit was more likely than not to be instituted or close at hand.',
      proposition: 'Under section 2(c)(11), a public body may discuss merely possible litigation in closed session only if it has reasonable grounds to believe the action is probable or imminent, and the basis for that finding must be recorded and entered into the closed session minutes.',
      letterText: 'In Binding Opinion 16-007 (2016), the Counselor held that a village board violated section 2(a) of OMA by closing a meeting to discuss the mere possibility of litigation without reasonable grounds to find the action probable or imminent, and without recording the basis for that finding in the closed session minutes.'
    },
    {
      id: '16-013', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-013 (2016)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(1)' },
      holding: 'The Lebanon City Council violated section 2(a) of OMA by closing a portion of its September 26, 2016, meeting to discuss an across the board pay raise for City employees and its impact on the City budget. Section 2(c)(1) applies to discussions concerning specific employees and does not permit closed discussion of budgetary matters concerning broad categories of employees.',
      proposition: 'A public body may not discuss an across the board pay raise for a category of employees, or its budget impact, in closed session under section 2(c)(1), which is limited to specific employees.',
      letterText: 'In Binding Opinion 16-013 (2016), the Counselor held that a city council violated section 2(a) of OMA by discussing an across the board employee pay raise in closed session, because section 2(c)(1) covers specific employees and not broad categories of employees or budget matters.'
    },
    {
      id: '16-014', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-014 (2016)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['recording'] },
      holding: 'The Norridge School District 80 Board of Education violated section 2.05 of OMA by prohibiting a member of the public from recording the open session of its September 20, 2016, meeting because he had not given 24 hours advance notice of his intent to record. The Board did not show that enforcing its advance notice policy was reasonably necessary to prevent interference with the meeting or to protect the safety of those in attendance, and the opinion states that the written policy impermissibly conflicts with OMA.',
      proposition: 'A public body may not bar a person from recording an open meeting for failure to give advance notice unless it shows the restriction is reasonably necessary to prevent interference with the meeting or to protect safety.',
      letterText: 'In Binding Opinion 16-014 (2016), the Counselor held that a school board violated section 2.05 of OMA by prohibiting a member of the public from recording an open session for lack of 24 hours advance notice, where the board showed no reasonable necessity for that restriction.'
    },
    {
      id: '16-015', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-015 (2016)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Village of Caseyville Board of Trustees violated section 2.02(c) of OMA at its November 16, 2016, meeting by voting to amend and approve a settlement agreement when the general subject matter of that final action was not included on the meeting agenda. The Board was directed to reconsider the action at a properly noticed meeting whose agenda contains the general subject matter of the amendment and approval of the settlement agreement.',
      proposition: 'A public body may not take final action on a matter whose general subject matter does not appear on the posted meeting agenda.',
      letterText: 'In Binding Opinion 16-015 (2016), the Counselor held that a village board violated section 2.02(c) of OMA by voting to amend and approve a settlement agreement that was not identified in any way on its meeting agenda.'
    },
    {
      id: '17-004', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-004 (2017)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(11)' },
      holding: 'The City of Bloomington City Council violated section 2(a) of OMA at its February 20, 2017, meeting by discussing in closed session matters related to an intergovernmental agreement, the Metro-Zone Master Agreement, that were not authorized by section 2(c)(11). The closed session discussion focused on the course of action to take on the agreement itself rather than on the strategies, posture, theories, and consequences of pending, probable, or imminent litigation.',
      proposition: 'Section 2(c)(11) permits closed discussion of litigation strategy, but it does not authorize a public body to decide in closed session what action to take on the underlying issue that is likely to be the subject of the litigation.',
      letterText: 'In Binding Opinion 17-004 (2017), the Counselor held that a city council violated section 2(a) of OMA by using the litigation exception in section 2(c)(11) to discuss in closed session its course of action on an intergovernmental agreement, rather than the strategy or posture of litigation.'
    },
    {
      id: '17-013', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-013 (2017)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(4)' },
      holding: 'The Village of Mapleton Board of Trustees violated section 2(a) of OMA at its August 8, 2017, meeting by discussing the comments and conduct of one of its own members in closed session. Section 2(c)(4) did not authorize the discussion because no adjudicatory or quasi-adjudicatory process applied and the Board acted as a legislative body, and section 2(c)(3) also would not authorize it because the Board has no power under law or ordinance to remove a Board member.',
      proposition: 'A public body may not discuss the conduct of one of its own members in closed session under section 2(c)(4) where no quasi-adjudicative proceeding applies, or under section 2(c)(3) where the body has no power to remove the member.',
      letterText: 'In Binding Opinion 17-013 (2017), the Counselor held that a village board violated section 2(a) of OMA by discussing the conduct of one of its own members in closed session, because neither section 2(c)(4) nor section 2(c)(3) authorized that discussion.'
    },
    {
      id: '18-012', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-012 (2018)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(1)' },
      holding: 'The Western Illinois University Board of Trustees violated section 2(a) of OMA by discussing its budget, layoffs, and related matters in closed session on June 28, 2018. The closed session primarily covered budgetary matters and categories of employees rather than specific employees, which section 2(c)(1) does not authorize, and the Board was directed to release the closed session minutes and verbatim recording for those portions, except the discrete portion concerning a specific employee contract.',
      proposition: 'Section 2(c)(1) covers discussion of specific employees only, so a public body may not discuss its budget, layoffs, or categories of employees in closed session under that exception.',
      letterText: 'In Binding Opinion 18-012 (2018), the Counselor held that a university board violated section 2(a) of OMA by discussing budget and layoff matters affecting categories of employees in closed session, because section 2(c)(1) is limited to specific employees.'
    },
    {
      id: '18-015', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-015 (2018)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(1)' },
      holding: 'The Finance Committee of the McLean County Board violated section 2(a) of OMA at its June 6, 2018, meeting by discussing in closed session matters related to elected county officials, including their duties and salaries. Elected officials are not employees within section 2(c)(1), the Committee had no authority over the manner of their work or to terminate them, and section 2(c)(3) also would not authorize the discussion because the Committee has no power to remove the county auditor or county coroner from office.',
      proposition: 'A public body may not use section 2(c)(1) to discuss the duties or salaries of elected officials in closed session, because elected officials are not employees of the body discussing them.',
      letterText: 'In Binding Opinion 18-015 (2018), the Counselor held that a county board committee violated section 2(a) of OMA by discussing the duties and salaries of elected county officials in closed session, because section 2(c)(1) covers employees and does not extend to elected officials.'
    },
    {
      id: '19-002', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-002 (2019)',
      keys: { track: 'oma', what: ['public-comment'], topics: ['public-comment'] },
      holding: 'The Lyons Elementary School District 103 Board of Education violated section 2.06(g) of OMA at its October 22, 2018, meeting by enforcing a rule limiting the public comment portion of the meeting to 15 minutes. The 15 minute limit appeared in a welcome handout but was not in Board Policy 2:230, the established and recorded public comment rules the Board had formally adopted, and the Board was directed to refrain from applying unestablished and unrecorded rules to restrict public comment.',
      proposition: 'A public body may restrict public comment only under rules it has established and recorded, and a limit that appears only in an unadopted handout cannot be enforced against speakers.',
      letterText: 'In Binding Opinion 19-002 (2019), the Counselor held that a school board violated section 2.06(g) of OMA by enforcing a 15 minute cap on public comment that was not part of its established and recorded public comment rules.'
    },
    {
      id: '19-004', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-004 (2019)',
      keys: { track: 'oma', what: ['public-recital'], topics: ['recital', 'final-action'] },
      holding: 'The Pinckneyville Community High School District 101 Board of Education violated section 2(e) of OMA at its January 28, 2019, meeting by taking final action on Resolution 2019-1, a Notice to Remedy, without an adequate public recital of the business being conducted. The Board was directed to reconsider and re-vote on the resolution after at least 48 hours notice on a properly posted agenda and a public recital identifying the particular transaction, including the name of the teacher being served the Notice of Remedy.',
      proposition: 'Before taking final action, a public body must publicly recite the nature of the matter under consideration with enough detail for the public to identify the particular transaction or business being conducted.',
      letterText: 'In Binding Opinion 19-004 (2019), the Counselor held that a school board violated section 2(e) of OMA by voting on a resolution without a public recital sufficient to inform the public of the business being conducted, and the board was directed to re-vote after proper notice and recital.'
    },
    {
      id: '19-009', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-009 (2019)',
      keys: { track: 'oma', what: ['public-comment'], topics: ['public-comment'] },
      holding: 'The City of Rushville City Council violated section 2.06(g) of OMA at its July 1, 2019, meeting by prohibiting a member of the public from addressing the Council during public comment because she did not live in the City. The Council produced no established and recorded rule requiring residency, and the opinion states that even an established and recorded residency rule would violate section 2.06(g).',
      proposition: 'A public body may not limit public comment to residents of its own jurisdiction, whether by an unrecorded practice or by an established and recorded rule.',
      letterText: 'In Binding Opinion 19-009 (2019), the Counselor held that a city council violated section 2.06(g) of OMA by barring a nonresident from speaking during public comment, and that even an established and recorded rule limiting comment to city residents would violate that section.'
    },
    {
      id: '19-012', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-012 (2019)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The City of Newton City Council violated section 2.02(c) of OMA at its August 20, 2019, meeting by approving an ordinance increasing application fees for permits when the agenda item only cited the City Code section to be amended. The agenda item did not state the general subject matter of the final action, incorporate the code provision by reference, or contain a hyperlink to it, and the Council was directed to reconsider the ordinance at a properly noticed meeting.',
      proposition: 'An agenda item that only cites the code section to be amended does not give advance notice of final action, because the agenda itself must identify the general subject matter of the action in plain language.',
      letterText: 'In Binding Opinion 19-012 (2019), the Counselor held that a city council violated section 2.02(c) of OMA by approving a fee increase ordinance that its agenda identified only by the code section to be amended, without stating the general subject matter of the final action.'
    },
    {
      id: '20-001', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-001 (2020)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['minutes'] },
      holding: 'The Village of Sauk Village board violated section 2.06(b) because it did not approve the minutes of its September 10, 2019 regular meeting, its September 10, 2019 special meeting, or its September 17, 2019 Committee of the Whole meeting until November 12, 2019, after the statutory period had expired. Section 2.06(b) contains no exception for meeting frequency or staffing shortages, and the board was directed to develop protocols to approve minutes on time.',
      proposition: 'A public body must approve meeting minutes within 30 days after the meeting or at its second subsequent regular meeting, whichever is later, with no exception for staffing shortages or meeting frequency.',
      letterText: 'In Binding Opinion 20-001 (2020), the Counselor held that a village board violated section 2.06(b) of OMA by failing to approve minutes of three meetings within the time period specified by OMA.'
    },
    {
      id: '20-004', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-004 (2020)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(1)' },
      holding: 'The South Loop Elementary School Local School Council violated section 2(a) at its February 12, 2020 meeting by discussing in closed session the schedule and process for evaluating the school principal, including how survey results would be used and how scores would be calculated. That process discussion fell outside section 2(c)(1), and the council was directed to disclose the verbatim recording of the unauthorized portions of the discussion.',
      proposition: 'Section 2(c)(1) covers discussion of a specific employee, not the schedule or process for evaluating an employee or considerations that apply to a category of employees.',
      letterText: 'In Binding Opinion 20-004 (2020), the Counselor held that a local school council violated section 2(a) of OMA by discussing the schedule and process for evaluating its principal in closed session, outside the scope of section 2(c)(1).'
    },
    {
      id: '20-007', kind: 'binding opinion', year: 2020,
      cite: 'Binding Opinion 20-007 (2020)',
      keys: { track: 'oma', what: ['access-convenience'], topics: ['remote-meeting', 'access'] },
      holding: 'The Village of Roanoke Board of Trustees violated section 7(e)(4) of OMA at its remotely held September 8, 2020, meeting by muting a discussion of public business during open session, so members of the public could not contemporaneously hear all discussion. The Board was directed to make publicly available the complete verbatim record of the open session portion of the meeting.',
      proposition: 'Muting any open session discussion of public business at a remote meeting violates OMA because the public must be given access to contemporaneously hear all discussion, testimony, and roll call votes.',
      letterText: 'In Binding Opinion 20-007 (2020), the Counselor held that a board violated section 7(e)(4) of OMA by muting a discussion of public business during a remotely held meeting, because the public could not contemporaneously hear all discussion as the statute requires.'
    },
    {
      id: '21-003', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-003 (2021)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(11)' },
      holding: 'The City of Hillsboro council violated section 2(a) at its November 24, 2020 meeting by entering closed session under section 2(c)(11) to discuss sanitary and storm sewer main issues. The council also failed to find that litigation was probable or imminent and to record the basis for such a finding in its closed session minutes, as section 2(c)(11) requires, and it was directed to disclose the related portion of the verbatim recording and minutes.',
      proposition: 'Section 2(c)(11) does not authorize closed session discussion of an underlying decision or course of action that could give rise to litigation, and a body relying on probable or imminent litigation must make that finding and record its basis in the closed session minutes.',
      letterText: 'In Binding Opinion 21-003 (2021), the Counselor held that a city council violated section 2(a) of OMA by discussing sewer issues in closed session outside the scope of section 2(c)(11), and by failing to find that litigation was probable or imminent and record the basis for that finding.'
    },
    {
      id: '21-006', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-006 (2021)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['recording'] },
      holding: 'The Personnel Committee of the South Central Illinois Mass Transit District board violated section 2.06(a) at its March 18, 2021 meeting because it did not make a verbatim recording of the closed session portion of the meeting. The board and its committees were directed to promptly adopt procedures to ensure that all of their closed sessions are properly recorded.',
      proposition: 'Section 2.06(a) requires every public body, including its committees and other subsidiary bodies, to keep a verbatim record of all its closed meetings in the form of an audio or video recording.',
      letterText: 'In Binding Opinion 21-006 (2021), the Counselor held that a transit district personnel committee violated section 2.06(a) of OMA by failing to make a verbatim recording of the closed session portion of its meeting.'
    },
    {
      id: '21-009', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-009 (2021)',
      keys: { track: 'oma', what: ['public-comment'], topics: ['public-comment'] },
      holding: 'The Hillsboro District 3 board violated section 2.06(g) at its June 15, 2021 meeting because it did not provide an opportunity for public comment in open session. Instead it required members of the public who signed up for public comment, including comment on retention of coaches, to address the board in closed session.',
      proposition: 'Section 2.06(g) requires a public body to give members of the public a chance to address it in open session, and it may not require public comment to be given in closed session.',
      letterText: 'In Binding Opinion 21-009 (2021), the Counselor held that a school board violated section 2.06(g) of OMA by requiring public comment to be provided in closed session instead of providing an opportunity for public comment in open session.'
    },
    {
      id: '22-003', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-003 (2022)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['remote-meeting', 'notice'] },
      holding: 'The City of Sumner council held an improper remote meeting on January 11, 2022 and violated OMA by failing to give sufficient notice of the meeting, failing to provide adequate public access, and failing to make a verbatim audio or video recording. The posted agenda said the meeting was by Zoom but gave no telephone number or web based link for access before the meeting began.',
      proposition: 'A body holding a remote meeting under section 7(e) must include the remote access information in the meeting notice or agenda, provide public access to hear the meeting as it happens, and make and keep a verbatim audio or video recording.',
      letterText: 'In Binding Opinion 22-003 (2022), the Counselor held that a city council violated OMA by holding a remote meeting without sufficient notice, without adequate public access, and without a verbatim audio or video recording of the meeting.'
    },
    {
      id: '22-006', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-006 (2022)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Community Consolidated District 93 board violated section 2.02(c) at its February 10, 2022 meeting by changing its masking guidelines for students and staff without setting forth the general subject matter of that final action on the meeting agenda. The decision counted as final action even though the board did not conduct a formal vote to approve the change.',
      proposition: 'Final action includes a decision that resolves a matter even without a formal vote, and the general subject matter of that action must appear on the posted agenda.',
      letterText: 'In Binding Opinion 22-006 (2022), the Counselor held that a school board violated section 2.02(c) of OMA by taking final action to change its masking guidelines without setting forth the general subject matter of that action on the meeting agenda.'
    },
    {
      id: '22-007', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-007 (2022)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['remote-meeting', 'access'] },
      holding: 'The Village of University Park board held improper remote meetings on January 25, 2022 and February 22, 2022 and violated OMA by failing to provide the public with adequate access to them. The agendas posted on the village website gave no telephone number, web based link, or other means for the public to access the meetings before they began.',
      proposition: 'A body holding a remote meeting under section 7(e) must post notice of the access information, such as a telephone number or a web based link, so the public can hear the meeting as it happens.',
      letterText: 'In Binding Opinion 22-007 (2022), the Counselor held that a village board violated OMA by holding remote meetings without posting a telephone number, web based link, or other means for the public to access the meetings in advance.'
    },
    {
      id: '22-008', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-008 (2022)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Farm Committee of the Shelby County Board violated section 2.02(c) at its April 7, 2022 meeting by voting to recommend that the board borrow money for crop expenses and attain crop insurance, without including the general subject matter of those final actions on its agenda. An agenda item about discussing and voting on recommendations on farming options did not identify those subjects.',
      proposition: 'An agenda must identify the general subject matter of anticipated final actions, and a broad item about recommendations on a general topic does not cover specific actions such as borrowing money or obtaining insurance.',
      letterText: 'In Binding Opinion 22-008 (2022), the Counselor held that a county board committee violated section 2.02(c) of OMA by taking final action on matters whose general subject matter was not included on its meeting agenda.'
    },
    {
      id: '22-010', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-010 (2022)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(11)' },
      holding: 'The Du Quoin District 300 board violated section 2(a) in one closed session at its April 7, 2022 special meeting by discussing bids for a student transportation contract, a matter outside section 2(c)(11) and section 2(c)(14), and it also violated section 2a by failing in open session to cite a specific exception as the basis for closing that session. The board did not violate OMA in its first and third closed sessions that day, which stayed within the section 2(c)(1) exception it had cited.',
      proposition: 'Section 2(c)(11) does not authorize closed session discussion of an underlying decision or course of action that could give rise to litigation, and a body must cite a specific section 2 exception in open session before closing a meeting.',
      letterText: 'In Binding Opinion 22-010 (2022), the Counselor held that a school board violated section 2(a) of OMA by discussing transportation contract bids in closed session outside the scope of section 2(c)(11), and by failing to cite a specific exception in open session before closing that session.'
    },
    {
      id: '22-012', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-012 (2022)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(5)' },
      holding: 'The Decatur District 61 board violated section 2(a) during 16 meetings between October 12, 2021 and June 28, 2022 by entering closed session under section 2(c)(5) to discuss building a new school with COVID-19 relief funds and pursuing an amendment to state law to do so. Those subjects were not pertinent to purchasing or leasing real property, and the board was directed to disclose the related closed session recordings and minutes, with only portions directly concerning the relative merits of particular properties subject to redaction.',
      proposition: 'Section 2(c)(5) covers deliberations about purchasing or leasing real property, not the broader underlying project, such as building a new school or seeking a change in state law to fund it.',
      letterText: 'In Binding Opinion 22-012 (2022), the Counselor held that a school board violated section 2(a) of OMA by using the section 2(c)(5) real property exception to discuss building a new school with relief funds, a subject beyond purchasing or leasing real property.'
    },
    {
      id: '23-003', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-003 (2023)',
      keys: { track: 'oma', what: ['private-meeting'], topics: ['private-meeting'] },
      holding: 'The Board of Trustees for the Stickney-Forest View Public Library District violated OMA by holding an improper private meeting on November 28, 2022, without providing advance public notice or complying with the other requirements of OMA. Three board members, a majority of a quorum of the seven member board, engaged in an interactive discussion with library staff about public business, so the gathering was a meeting subject to OMA. The Board was directed to make the video recording of the gathering publicly available and to generate and approve written minutes for it.',
      proposition: 'A gathering of a majority of a quorum of a public body that engages in interactive discussion of public business is a meeting subject to OMA, even if the discussion is held to collect information.',
      letterText: 'In Binding Opinion 23-003 (2023), the Counselor held that a library district board violated OMA by holding a private meeting at which three members, a majority of a quorum, discussed public business with staff without notice or compliance with OMA.'
    },
    {
      id: '23-004', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-004 (2023)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Board of Education of Township High School District 214 violated section 2.02(c) of OMA at its September 15, 2022, meeting by taking final action to approve a severance agreement with an assistant superintendent without setting forth the general subject matter of that vote on the posted meeting agenda. The agenda items identified neither the type of employee nor the type of personnel transaction, and the Board was directed to re-vote on the severance agreement under a sufficiently detailed agenda item at a properly noticed open meeting and to identify on future agendas the general type of employee and the general type of personnel transaction.',
      proposition: 'An agenda that refers only to a general personnel category does not satisfy section 2.02(c) for a personnel transaction; the agenda must identify the general type of employee and the general type of transaction to be approved.',
      letterText: 'In Binding Opinion 23-004 (2023), the Counselor held that a school board violated section 2.02(c) of OMA by approving a severance agreement with an assistant superintendent when the agenda identified neither the type of employee nor the type of personnel transaction.'
    },
    {
      id: '23-005', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-005 (2023)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(6)' },
      holding: 'The Lyons Township High School District 204 Board of Education violated OMA at its January 23, 2023, regular meeting by discussing in closed session matters outside the scope of the section 2(c)(6) exception. The exception did not authorize closed session discussion of marketing and selling a parcel of property, or of possible courses of action following a potential rejection of bids, because the discussion did not directly pertain to setting the price for sale of the property and the Board did not discuss setting that price. The Board was directed to disclose and make publicly available the closed session verbatim recordings and closed session minutes of that meeting.',
      proposition: 'The section 2(c)(6) exception allows closed session discussion only of setting the price for sale or lease of property, and it does not cover broader discussion of marketing and selling property or of steps that might follow a rejection of bids.',
      letterText: 'In Binding Opinion 23-005 (2023), the Counselor held that a school board violated OMA by discussing marketing and selling property and possible steps after a rejection of bids in closed session, because those topics did not directly pertain to setting the price for sale of the property under section 2(c)(6).'
    },
    {
      id: '23-013', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-013 (2023)',
      keys: { track: 'oma', what: ['public-comment'], topics: ['public-comment'] },
      holding: 'The Wheaton Warrenville District 200 board violated section 2.06(g) at its June 14, 2023 meeting by stopping a speaker during public comment on the assumption she intended to address a personnel matter. Its governing policy contained no established and recorded rule restricting comment on personnel matters, and an agenda note asking that personnel matters be raised privately was not shown to have been established and recorded as a rule.',
      proposition: 'A public body may restrict public comment only under its established and recorded rules, and may not cut off a speaker under a restriction that is not in those rules.',
      letterText: 'In Binding Opinion 23-013 (2023), the Counselor held that a board violated section 2.06(g) of OMA by imposing a restriction on public comment that was not authorized by its established and recorded rules.'
    },
    {
      id: '23-014', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-014 (2023)',
      keys: { track: 'oma', what: ['closed-session-final-action'], topics: ['closed-session', 'final-action'] },
      holding: 'The Village of Skokie board violated section 2(e) by taking final action during the closed session portion of its October 2, 2023 meeting, when it voted there to approve closed session minutes. The board was directed to put approval of the June 5, 2023 closed session minutes on the agenda of its next regular meeting and to give an adequate public recital before any vote on that approval.',
      proposition: 'Final action, including a vote to approve closed session minutes, may not be taken in closed session and must be taken in open session after an adequate public recital.',
      letterText: 'In Binding Opinion 23-014 (2023), the Counselor held that a village board violated section 2(e) of OMA by taking final action in closed session, and directed it to place the matter on an open meeting agenda and give an adequate public recital before voting.'
    },
    {
      id: '23-016', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-016 (2023)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(1), (c)(4), (c)(10)' },
      holding: 'The Yorkville District 115 board violated section 2(a) at its August 7, 2023 meeting by discussing removal of the book Just Mercy from a curriculum in closed session. The discussion was not authorized by sections 2(c)(1), 2(c)(4), or 2(c)(10), and the board was directed to disclose the closed session verbatim recording, with only the portions referring to a particular student subject to redaction, and to revise and disclose the closed session minutes.',
      proposition: 'A curriculum decision that affects whole groups of students is not a matter concerning specific employees, a quasi-adjudicative hearing, or an individual student, and may not be discussed in closed session under sections 2(c)(1), 2(c)(4), or 2(c)(10).',
      letterText: 'In Binding Opinion 23-016 (2023), the Counselor held that a school board violated section 2(a) of OMA by discussing removal of a book from a curriculum in closed session, because that discussion fell outside the closed session exceptions the board relied on.'
    },
    {
      id: '24-003', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-003 (2024)',
      keys: { track: 'oma', what: ['closed-session-final-action'], topics: ['closed-session', 'final-action'] },
      holding: 'The City of Evanston City Council violated section 2(e) of OMA during the closed session portion of its October 16, 2023, meeting by taking final action to authorize an exclusive representation agreement with a real estate broker. The Council was directed to address that action in open session with a public recital in accordance with section 2(e).',
      proposition: 'A public body violates section 2(e) of OMA when it takes final action in closed session, because final action may be taken only in open session after a public recital.',
      letterText: 'In Binding Opinion 24-003 (2024), the Counselor held that a city council violated section 2(e) of OMA by taking final action in closed session to authorize an exclusive representation agreement with a real estate broker.'
    },
    {
      id: '24-007', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-007 (2024)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Village of Princeville Board of Trustees violated section 2.02(c) of OMA in connection with its March 5, 2024, meeting by failing to provide the public with advance notice of its final action authorizing the purchase of a vehicle, because that purchase was not on the meeting agenda. The Board did not violate section 7(a) of OMA by allowing a member to attend its February 5, 2024, March 5, 2024, and March 19, 2024, regular meetings by means other than his physical presence because of employment purposes.',
      proposition: 'A public body violates section 2.02(c) of OMA when it takes final action on a matter, such as authorizing a vehicle purchase, that was not on the meeting agenda.',
      letterText: 'In Binding Opinion 24-007 (2024), the Counselor held that a village board violated section 2.02(c) of OMA by taking final action to authorize the purchase of a vehicle without providing the public advance notice of that action on the meeting agenda.'
    },
    {
      id: '24-010', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-010 (2024)',
      keys: { track: 'oma', what: ['access-convenience'], topics: ['access'] },
      holding: 'The Village of Dolton Board of Trustees violated OMA by failing to make its June 3, 2024, and July 1, 2024, meetings convenient and open to the public. The Board was directed to take measures to make its meetings convenient and open and to avoid conditions and atmosphere that may deter the public from attending meetings.',
      proposition: 'A public body violates OMA when the conditions of its meetings fail to make them convenient and open to the public.',
      letterText: 'In Binding Opinion 24-010 (2024), the Counselor held that a village board violated OMA by failing to make its June 3, 2024, and July 1, 2024, meetings convenient and open to the public.'
    },
    {
      id: '24-013', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-013 (2024)',
      keys: { track: 'oma', what: ['notice-minutes-recording'], topics: ['notice'] },
      holding: 'The Village of Marissa Board of Trustees violated section 2.03 of OMA because, after voting on June 3, 2024, to move its regular meetings from the third Monday of the month to the third Wednesday of the month, it did not give at least 10 days notice of the changed meeting dates before the July 17, 2024, meeting, and a newspaper article about the change was not the notice by publication that section 2.03 requires. Because the Board later published a legal notice of its changed regular meeting dates, no further action was required at that time, and the Board was directed to fully comply with section 2.03 for future changes.',
      proposition: 'When a public body changes the dates of its regular meetings, section 2.03 of OMA requires at least 10 days advance notice of the change, and a news article about the change does not satisfy that notice requirement.',
      letterText: 'In Binding Opinion 24-013 (2024), the Counselor held that a village board violated section 2.03 of OMA by changing its regular meeting dates without giving the required advance notice, and that a newspaper article about the change did not constitute the required notice by publication.'
    },
    {
      id: '25-007', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-007 (2025)',
      keys: { track: 'oma', what: ['subsidiary-body'], topics: ['subsidiary-body'] },
      holding: 'The City of Peru Pool Committee is a subsidiary body subject to the requirements of OMA, and it violated OMA in connection with its March 10, 2025, meeting by not complying with those requirements. The Committee was directed to ensure that future meetings comply with OMA, including posting meeting notices and agendas, allowing an opportunity for public comment, and preparing meeting minutes, and its members were directed to complete the OMA electronic training curriculum.',
      proposition: 'An informal committee appointed by a public body to discuss public business can be a subsidiary body subject to OMA, and its meetings must comply with OMA notice, agenda, public comment, and minutes requirements.',
      letterText: 'In Binding Opinion 25-007 (2025), the Counselor held that an informal city pool committee was a subsidiary body subject to OMA and violated OMA by holding a meeting that did not comply with the Act requirements.'
    },
    {
      id: '25-009', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-009 (2025)',
      keys: { track: 'oma', what: ['public-recital'], topics: ['recital', 'final-action'] },
      holding: 'The Village of Sauk Village Board of Trustees violated section 2(e) of OMA at its April 28, 2025, meeting by failing to provide an adequate public recital before voting on an appointment to fill a vacancy on the Board. The recital stated only that the Board would consider appointing an individual to fill the vacancy and did not name or identify the proposed appointee in any manner. The Board was directed to amend the approved minutes of that meeting to include the name of the proposed appointee.',
      proposition: 'A public recital before a vote to appoint a person to public office is inadequate under section 2(e) if it does not name or identify the proposed appointee.',
      letterText: 'In Binding Opinion 25-009 (2025), the Counselor held that a village board violated section 2(e) of OMA because the public recital before its vote to fill a board vacancy did not name or identify the proposed appointee.'
    },
    {
      id: '25-011', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-011 (2025)',
      keys: { track: 'oma', what: ['private-meeting'], topics: ['private-meeting'] },
      holding: 'The Washington County Board violated OMA by holding an improper private meeting on April 30, 2025. The Board was directed to address the minutes of that meeting and to ensure that future gatherings in which five or more of its members engage in deliberative discussions of public business are held in full compliance with OMA.',
      proposition: 'A gathering attended by enough members of a public body to engage in deliberative discussion of public business is a meeting subject to OMA, even when it is hosted by a private company and described as informational.',
      letterText: 'In Binding Opinion 25-011 (2025), the Counselor held that a county board violated OMA by holding an improper private meeting on April 30, 2025, and directed it to ensure that future gatherings of five or more members who deliberate on public business comply with OMA.'
    },
    {
      id: '26-001', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-001 (2026)',
      keys: { track: 'oma', what: ['public-comment'], topics: ['public-comment'] },
      holding: 'The Village of Sauk Village Board of Trustees violated OMA by improperly limiting and interfering with a speaker opportunity to address public officials during the November 4, 2025, Committee of the Whole meeting. The Board was directed to ensure that future meetings comply with OMA and that it restrict public comment only in accordance with established and recorded rules designed to accommodate the public right to address the Board within an orderly and efficient meeting.',
      proposition: 'A public body may restrict public comment only in accordance with its established and recorded rules, and it may not otherwise limit or interfere with a speaker opportunity to address public officials.',
      letterText: 'In Binding Opinion 26-001 (2026), the Counselor held that a board violated OMA by improperly limiting and interfering with a speaker opportunity to address public officials, and that public comment may be restricted only in accordance with established and recorded rules.'
    },
    {
      id: '26-003', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-003 (2026)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(11)' },
      holding: 'The Village of Caseyville Board of Trustees violated OMA at its January 21, 2026, meeting by failing to follow the proper procedure for entering closed session and by holding a closed session discussion of overdue TIF loans that was not authorized by any exception. The Board did not cite a specific section 2(c) exception or record it in the minutes, and the litigation exception in section 2(c)(11) did not apply because the Board made no finding that litigation was probable or imminent and the discussion did not pertain to pending, probable, or imminent litigation. The Board was directed to make the closed session verbatim recording publicly available.',
      proposition: 'A closed session discussion of overdue loans is not authorized by the section 2(c)(11) litigation exception where litigation is only an option being considered and the body has made no finding that litigation is probable or imminent.',
      letterText: 'In Binding Opinion 26-003 (2026), the Counselor held that a board violated OMA by entering closed session without citing a specific section 2(c) exception and by discussing overdue loans in closed session, because the section 2(c)(11) litigation exception did not apply where no finding was made that litigation was probable or imminent.'
    },
    {
      id: '26-004', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-004 (2026)',
      keys: { track: 'oma', what: ['closed-session-discussion'], topics: ['closed-session'], exception: '(c)(5)' },
      holding: 'The City of Lebanon City Council violated section 2(a) of OMA at its December 22, 2025, and February 9, 2026, meetings by discussing in closed session topics not authorized by any exception. The section 2(c)(5) exception authorized discussion of properties the City potentially could purchase, but it did not authorize discussion of the Council future plans for its existing City Hall building, including its condition, possible disposition, and related financial matters. The Council was directed to disclose and make publicly available the portions of the closed session recordings and minutes that concern the current City Hall building.',
      proposition: 'The section 2(c)(5) exception for purchasing or leasing real property does not authorize closed session discussion of a public body future plans for property it already owns.',
      letterText: 'In Binding Opinion 26-004 (2026), the Counselor held that a city council violated OMA by discussing its future plans for its existing City Hall building in closed session, because the section 2(c)(5) real property exception covered only the potential purchase of other properties and not plans for property the city already owned.'
    },
    {
      id: '26-005', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-005 (2026)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Village of Okawville Board of Trustees violated OMA in connection with its February 23, 2026, meeting by failing to provide the public with advance notice of its vote to terminate the employment of a Village police officer. The general subject matter of that final action was not set forth on the meeting agenda.',
      proposition: 'A public body violates OMA when it takes final action, such as voting to terminate an employee, without setting forth the general subject matter of that action on the posted meeting agenda.',
      letterText: 'In Binding Opinion 26-005 (2026), the Counselor held that a village board violated OMA by voting to terminate a police officer without providing the public advance notice of that vote on the meeting agenda.'
    },
    {
      id: '26-007', kind: 'binding opinion', year: 2026,
      cite: 'Binding Opinion 26-007 (2026)',
      keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'final-action'] },
      holding: 'The Thornton Township Board of Trustees violated section 2.02(c) of OMA at its April 20, 2026, meeting by taking final action to approve the creation of five Township employment positions without setting forth the general subject matter of that action on the posted meeting agenda, and it was directed to re-vote after posting an agenda that sets forth the general subject matter. The Board did not violate the public recital requirement, because it satisfied section 2(e) by providing an adequate public recital before taking final action.',
      proposition: 'A public body violates section 2.02(c) of OMA when it takes final action on a matter whose general subject matter was not set forth on the posted meeting agenda, even if an agenda item referred generally to a report that contained the proposal.',
      letterText: 'In Binding Opinion 26-007 (2026), the Counselor held that a township board violated section 2.02(c) of OMA by approving the creation of five employment positions when the agenda item referred only to approval of a supervisor report and did not set forth the general subject matter of that final action.'
    }
  ];
  if (typeof window !== 'undefined') window.AtlasGateOmaDecisions = DECISIONS;
  if (typeof globalThis !== 'undefined') globalThis.AtlasGateOmaDecisions = DECISIONS;
  if (typeof module !== 'undefined' && module.exports) module.exports = DECISIONS;
})();
