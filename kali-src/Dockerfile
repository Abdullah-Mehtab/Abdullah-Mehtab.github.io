# ABOUTME: Builds the 32-bit Kali machine that /kali/ runs in the visitor's browser through v86.
# ABOUTME: Kali has no 32-bit kernel since October 2024, so the kernel and its boot image come from Debian 12.

# What stage 3 builds on: stage 2 as built here, or the image of an earlier stage 2 (kali-box-packages), which
# build.mjs passes with KALI_KEEP_PACKAGES=1. Stage 2 installs from the live mirrors, so building it again brings that
# day's packages and kernel and replaces most of the machine's published files; a change to the machine's own programs
# (rootfs/ and stage 3) does not need that. Always building everything was the alternative, and was rejected for it.
ARG PACKAGES=packages

# Stage 1: Debian 12's 32-bit kernel and an initrd that mounts the root over v86's 9p filesystem.
# The 9p boot follows v86's own tools/docker/debian/Dockerfile.
# Base images are pinned by digest so a rebuild starts from the same system; the packages apt installs on top still
# come from the live mirrors.
FROM i386/debian:bookworm-slim@sha256:a374a55607846b2be38f8a99c56ce70928b0624d9da3e8ac48c9e39970012792 AS kernel
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y --no-install-recommends linux-image-686 initramfs-tools \
    && rm -rf /var/lib/apt/lists/*
RUN printf '%s\n' 9p 9pnet 9pnet_virtio virtio virtio_ring virtio_pci >> /etc/initramfs-tools/modules \
    && sed -i 's/^MODULES=.*/MODULES=list/' /etc/initramfs-tools/initramfs.conf \
    && echo 'BOOT=boot-9p' >> /etc/initramfs-tools/initramfs.conf
RUN printf '%s\n' \
    '#!/bin/sh' \
    'case $1 in prereqs) exit 0;; esac' \
    '. /scripts/functions' \
    'mkdir -p ${rootmnt}' \
    'mount -n -t 9p -o trans=virtio,version=9p2000.L,cache=loose,rw host9p ${rootmnt}' \
    > /etc/initramfs-tools/scripts/boot-9p \
    && chmod +x /etc/initramfs-tools/scripts/boot-9p \
    && update-initramfs -u \
    && mkdir -p /out/boot /out/modules \
    && cp /boot/vmlinuz-* /out/boot/vmlinuz && cp /boot/initrd.img-* /out/boot/initrd.img \
    && cp /lib/modules/*/kernel/drivers/net/ethernet/8390/8390.ko* \
          /lib/modules/*/kernel/drivers/net/ethernet/8390/ne2k-pci.ko* /out/modules/

# Stage 2: the machine's packages, Kali's 32-bit userland, with the kernel's modules and boot files from stage 1.
FROM kalilinux/kali-rolling@sha256:7997e0581c4f5c185cfe6773d5cae8fcc7c6b79798726ccaabf843af4bcd2013 AS packages
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       zsh zsh-syntax-highlighting zsh-autosuggestions \
       nmap ncat netcat-traditional curl whatweb dirb iproute2 iputils-ping kmod sudo util-linux-extra \
       sqlmap hydra john gobuster ffuf nikto tcpdump smbclient enum4linux netdiscover wfuzz wordlists \
       openssh-server kexec-tools \
       less nano procps file dnsutils \
       net-tools wget vim-tiny traceroute whois tree openssh-client ftp telnet htop psmisc lsof \
       bash-completion zip unzip python3 fastfetch man-db locales command-not-found \
       python3-pip python3-cryptography ca-certificates nodejs npm \
    && apt-get update && update-command-not-found \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* /var/cache/apt/* /var/log/apt/* /var/log/dpkg.log /usr/share/info/* \
    && find /usr/share/doc -type f ! -name copyright -delete \
    && find /usr/share/doc -depth -type d -empty -delete \
    && find /usr/share/locale -mindepth 1 -maxdepth 1 ! -name 'en*' -exec rm -rf {} + \
    && find /usr/share/man -mindepth 1 -maxdepth 1 ! -name 'man*' -exec rm -rf {} + \
    && sed -i 's/^# *en_US.UTF-8 UTF-8/en_US.UTF-8 UTF-8/' /etc/locale.gen && locale-gen \
    && echo 'LANG=en_US.UTF-8' > /etc/default/locale
# Kali's language is en_US.UTF-8; without it zsh runs in the C locale and pasted UTF-8 turns to escapes. Manual pages
# are kept in English only; other translations are removed for size. Each package's licence stays in
# /usr/share/doc/<package>/copyright; the rest of its documentation is removed for size.
COPY --from=kernel /out/modules/ /usr/local/lib/kali-box/
# The running kernel and its initrd, for "reboot": kali-term-mux loads them again with kexec.
COPY --from=kernel /out/boot/ /boot/

# Stage 3: the machine itself. No systemd: /sbin/kali-init is PID 1, which keeps the saved machine small and its
# start predictable.
FROM ${PACKAGES}
COPY rootfs/ /
# As on a Kali install: user kali, password kali, zsh for kali and root, sudo asks for the password, and the
# usual folders in the home directory.
RUN chmod 0755 /usr/sbin/kali-init /usr/local/bin/nmap /usr/local/sbin/kali-term-mux \
       /usr/local/bin/kali-power /usr/local/bin/systemctl /usr/local/bin/kali-open /usr/local/bin/who \
       /usr/local/sbin/kali-web-bridge \
    && test ! -e /etc/kali-web-bridge && test ! -e /usr/local/share/ca-certificates/kali-web-bridge.crt \
    && ln -s who /usr/local/bin/users \
    && for name in thunar mousepad qterminal x-terminal-emulator xfce4-terminal xdg-open exo-open; do \
         ln -s /usr/local/bin/kali-open /usr/bin/$name || exit 1; done \
    && for name in poweroff reboot halt shutdown; do ln -sf /usr/local/bin/kali-power /usr/sbin/$name; done \
    && for name in systemctl hostnamectl timedatectl journalctl; do \
         dpkg-divert --quiet --local --rename --divert /usr/bin/$name.systemd --add /usr/bin/$name \
         && ln -sf /usr/local/bin/systemctl /usr/bin/$name; done \
    && update-alternatives --install /usr/bin/vim vim /usr/bin/vim.tiny 15 \
    && rm -f /etc/systemd/system/multi-user.target.wants/* \
    && rm -f /usr/share/xrdp/kali.bmp \
    && mkdir -p /usr/share/wordlists \
    && ln -sf /usr/share/dirb/wordlists /usr/share/wordlists/dirb \
    && ln -sf /usr/share/john/password.lst /usr/share/wordlists/john.lst \
    && ln -sf /usr/share/nmap/nselib/data/passwords.lst /usr/share/wordlists/nmap.lst \
    && ln -sf /usr/share/wfuzz/wordlist /usr/share/wordlists/wfuzz \
    && useradd -m -s /usr/bin/zsh -G sudo kali && echo 'kali:kali' | chpasswd \
    && chsh -s /usr/bin/zsh root && cp /etc/skel/.zshrc /etc/skel/.zprofile /root/ \
    && echo 'kali ALL=(root) NOPASSWD: /usr/lib/nmap/nmap' > /etc/sudoers.d/kali-nmap \
    && chmod 0440 /etc/sudoers.d/kali-nmap \
    && cd /home/kali && mkdir -p Desktop Documents Downloads Music Pictures Public Templates Videos \
       .local/share/Trash/files .local/share/Trash/info .config/gtk-3.0 \
    && printf 'file:///home/kali/%s\n' Documents Downloads Music Pictures Videos > .config/gtk-3.0/bookmarks \
    && touch .hushlogin /root/.hushlogin \
    && mkdir -p .cache /root/.cache \
    && chown -R kali:kali /home/kali \
    && ln -sf /proc/mounts /etc/mtab \
    && su kali -c 'zsh -i -c exit' </dev/null >/dev/null 2>&1 \
    && zsh -i -c exit </dev/null >/dev/null 2>&1 \
    && test -s /home/kali/.cache/zcompdump && test -s /root/.cache/zcompdump \
    && for link in /usr/share/wordlists/*; do test -e "$link"; done \
    && test -s /usr/share/wordlists/rockyou.txt.gz && test -s /boot/vmlinuz && test -s /boot/initrd.img \
    && test -x /usr/sbin/kexec && test -x /etc/init.d/ssh && test -s /var/lib/command-not-found/commands.db \
    && test -z "$(find / -xdev \( -iname '*kali*' -o -iname '*dragon*' \) \( -iname '*.png' -o -iname '*.svg' -o -iname '*.bmp' \
         -o -iname '*.jpg' -o -iname '*.xpm' -o -iname '*.ico' \) 2>/dev/null)" \
    && test "$(readlink /usr/bin/systemctl)" = /usr/local/bin/systemctl && test -L /usr/sbin/reboot \
    && vim --version | grep -q 'VIM - Vi IMproved'
# Kali hashes passwords with yescrypt at cost 5, which a real processor checks in a blink. This machine's processor
# is emulated: one check took 3.8 s of it (measured 2026-12-09), at every login and every first sudo. Cost 1 is a
# sixteenth of the work. The hash in /etc/shadow still begins $y$, with another parameter field than a stock
# install's; passwords a visitor sets with passwd get the same cost. Rejected: SHA-512, which is quicker still but
# would show $6$ where Kali shows $y$.
RUN printf '%s\n' 'YESCRYPT_COST_FACTOR 1' >> /etc/login.defs \
    && sed -i '/pam_unix\.so/s/\byescrypt\b/yescrypt rounds=1/' /etc/pam.d/common-password \
    && echo 'kali:kali' | chpasswd -c YESCRYPT -s 1 \
    && grep -q '^YESCRYPT_COST_FACTOR 1$' /etc/login.defs && grep -q 'yescrypt rounds=1' /etc/pam.d/common-password \
    && grep -q '^kali:\$y\$' /etc/shadow
# systemd's own systemctl and friends are installed as dependencies but cannot work without systemd as PID 1, and
# Kali's sudo path has no /usr/local, so they are diverted (dpkg-divert, which package upgrades respect) and the
# box's versions take their names. poweroff, reboot, halt and shutdown live in /usr/sbin, as on Kali.
# The machine is modified Kali, and Kali's EULA (section 2) says modified software must replace every image carrying
# the "Kali Linux" trademark: kali-defaults' xrdp logo is the one such image here, and the build fails if one appears.
# kali-web-bridge's CA is not made here: each visitor's machine makes its own when the network is first turned on,
# so no private key is published with the machine's files (the build fails if one is in the image or the saved machine).
# pip, Node.js and npm reach PyPI and npm's registry through the bridge; both let web pages read them.
# command-not-found's index is built while the package lists are present, so a missing tool names the package that
# has it, as on Kali. thunar, mousepad, qterminal, xdg-open and the like open the page's own windows (kali-open); they
# live in /usr/bin as on Kali, where "sudo mousepad" finds them, and the build fails if a package already owns a name.
# kali-defaults greets a login shell on a minimal install with "Message from Kali developers: This is a minimal
# installation of Kali Linux..." until ~/.hushlogin exists. A desktop Kali is not a minimal install and shows no such
# message, so both kali and root have the file: without root's, a Root Terminal and "sudo -i" opened with the message.
# The editor is vim-tiny, for size, and that package gives only "vi": typing "vim", as on Kali, found no command. The
# alternative names it vim as well, as Debian's full vim packages do for theirs.
# The GTK bookmarks for the XDG folders, which Thunar lists under Places, are the ones xdg-user-dirs-gtk writes at a
# desktop login on Kali.
# /usr/share/wordlists holds rockyou.txt.gz (the wordlists package) and links to the lists the installed tools ship
# with, as on Kali. The build fails if a link points nowhere. Network services are off at boot, as Kali ships them;
# "sudo systemctl enable" turns one on. The 9p filesystem downloads a file only when it is read, so rockyou and the
# kernel cost nothing until used.
# Kali's .zshrc runs "compinit -d ~/.cache/zcompdump". Without that folder (a desktop session makes it on a real
# install) every new shell rescans about a thousand completion files, and in v86 each is a separate download: a new
# terminal took minutes. The index is built here, once, for kali and root.
