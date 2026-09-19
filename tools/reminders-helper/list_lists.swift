// list_lists.swift
// Print the title of every Reminders list (EKCalendar of type .reminder)
// using EventKit. One title per line on stdout.
//
// Build:  swiftc -O list_lists.swift -o list_lists
// Run:    ./list_lists

import EventKit
import Foundation

let store = EKEventStore()

// Permission request is async; block the CLI on a semaphore.
let sem = DispatchSemaphore(value: 0)
var granted = false
var requestError: Error?

let handler: EKEventStoreRequestAccessCompletionHandler = { ok, err in
    granted = ok
    requestError = err
    sem.signal()
}

if #available(macOS 14.0, *) {
    store.requestFullAccessToReminders(completion: handler)
} else {
    store.requestAccess(to: .reminder, completion: handler)
}
sem.wait()

if !granted {
    let msg = requestError?.localizedDescription ?? "permission denied"
    FileHandle.standardError.write(Data("reminders access denied: \(msg)\n".utf8))
    exit(1)
}

for cal in store.calendars(for: .reminder) {
    print(cal.title)
}
