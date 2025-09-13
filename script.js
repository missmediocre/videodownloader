class VideoDownloader {
    constructor() {
        this.apiUrl = 'https://api.guijianpan.com/waterRemoveDetail/xxmQsyByAk';
        this.apiKey = '38da326c1734495daa118245d76d7857';
        this.correctPassword = '123456';
        this.currentVideoData = null;
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.checkPassword();
    }
    
    bindEvents() {
        // 密码验证
        const passwordInput = document.getElementById('passwordInput');
        const submitPassword = document.getElementById('submitPassword');
        
        passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.verifyPassword();
            }
        });
        
        submitPassword.addEventListener('click', () => {
            this.verifyPassword();
        });
        
        // 解析按钮
        const parseBtn = document.getElementById('parseBtn');
        parseBtn.addEventListener('click', () => {
            this.parseVideo();
        });
        
        // 下载按钮
        const downloadVideo = document.getElementById('downloadVideo');
        const downloadCover = document.getElementById('downloadCover');
        
        downloadVideo.addEventListener('click', () => {
            this.downloadFile(this.currentVideoData.url, 'video.mp4');
        });
        
        downloadCover.addEventListener('click', () => {
            this.downloadFile(this.currentVideoData.cover, 'cover.jpg');
        });
        
        // 输入框回车事件
        const shareLink = document.getElementById('shareLink');
        shareLink.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.parseVideo();
            }
        });
    }
    
    checkPassword() {
        // 检查是否已经验证过密码
        const isVerified = sessionStorage.getItem('passwordVerified');
        if (isVerified === 'true') {
            this.showMainContent();
        } else {
            this.showPasswordModal();
        }
    }
    
    verifyPassword() {
        const passwordInput = document.getElementById('passwordInput');
        const passwordError = document.getElementById('passwordError');
        const password = passwordInput.value.trim();
        
        if (password === this.correctPassword) {
            sessionStorage.setItem('passwordVerified', 'true');
            this.showMainContent();
            passwordError.textContent = '';
        } else {
            passwordError.textContent = '密码错误，请重新输入';
            passwordInput.value = '';
            passwordInput.focus();
        }
    }
    
    showPasswordModal() {
        document.getElementById('passwordModal').classList.remove('hidden');
        document.getElementById('mainContent').classList.add('hidden');
        document.getElementById('passwordInput').focus();
    }
    
    showMainContent() {
        document.getElementById('passwordModal').classList.add('hidden');
        document.getElementById('mainContent').classList.remove('hidden');
    }
    
    extractUrl(text) {
        // 正则表达式匹配 http 或 https 链接
        const urlRegex = /https?:\/\/[^\s]+/g;
        const matches = text.match(urlRegex);
        
        if (matches && matches.length > 0) {
            // 返回第一个匹配的链接
            return matches[0];
        }
        
        return null;
    }
    
    async parseVideo() {
        const shareLink = document.getElementById('shareLink');
        const parseError = document.getElementById('parseError');
        const loading = document.getElementById('loading');
        const resultSection = document.getElementById('resultSection');
        const parseBtn = document.getElementById('parseBtn');
        
        const inputText = shareLink.value.trim();
        
        if (!inputText) {
            this.showError('请输入分享链接', parseError);
            return;
        }
        
        // 提取 URL
        const extractedUrl = this.extractUrl(inputText);
        if (!extractedUrl) {
            this.showError('未找到有效的链接，请确保链接包含 http 或 https', parseError);
            return;
        }
        
        // 清除错误信息
        parseError.textContent = '';
        
        // 显示加载状态
        loading.classList.remove('hidden');
        resultSection.classList.add('hidden');
        parseBtn.disabled = true;
        parseBtn.textContent = '解析中...';
        
        try {
            // 构建 API URL
            const apiUrl = `${this.apiUrl}?ak=${this.apiKey}&link=${encodeURIComponent(extractedUrl)}`;
            
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json',
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.code === '10000' && data.content && data.content.success) {
                this.displayResult(data.content);
            } else {
                throw new Error(data.msg || '解析失败，请检查链接是否正确');
            }
            
        } catch (error) {
            console.error('Parse error:', error);
            this.showError(`解析失败: ${error.message}`, parseError);
        } finally {
            // 隐藏加载状态
            loading.classList.add('hidden');
            parseBtn.disabled = false;
            parseBtn.textContent = '开始解析';
        }
    }
    
    displayResult(content) {
        const resultSection = document.getElementById('resultSection');
        const videoTitle = document.getElementById('videoTitle');
        const coverImage = document.getElementById('coverImage');
        
        // 保存当前视频数据
        this.currentVideoData = content;
        
        // 显示标题
        videoTitle.textContent = content.title || '无标题';
        
        // 显示封面
        if (content.cover) {
            coverImage.src = content.cover;
            coverImage.alt = '视频封面';
            coverImage.onerror = () => {
                coverImage.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"><rect width="300" height="200" fill="%23f1f2f6"/><text x="150" y="100" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="14" fill="%23666">封面加载失败</text></svg>';
            };
        }
        
        // 显示结果区域
        resultSection.classList.remove('hidden');
        
        // 滚动到结果区域
        resultSection.scrollIntoView({ behavior: 'smooth' });
        
        this.showToast('解析成功！', 'success');
    }
    
    async downloadFile(url, filename) {
        if (!url) {
            this.showToast('下载链接无效', 'error');
            return;
        }
        
        try {
            this.showToast('开始下载...', 'info');
            
            // 创建一个临时的 a 标签来触发下载
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.target = '_blank';
            
            // 对于跨域资源，尝试使用 fetch 下载
            try {
                const response = await fetch(url, { mode: 'no-cors' });
                // 如果 fetch 成功，直接使用链接下载
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                this.showToast('下载已开始', 'success');
            } catch (fetchError) {
                // 如果 fetch 失败，仍然尝试直接下载
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                this.showToast('下载已开始（如果没有开始，请右键保存）', 'success');
            }
            
        } catch (error) {
            console.error('Download error:', error);
            this.showToast('下载失败，请尝试右键保存链接', 'error');
        }
    }
    
    showError(message, element) {
        element.textContent = message;
        element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    
    showToast(message, type = 'success') {
        const toast = document.getElementById('downloadToast');
        const toastMessage = document.getElementById('toastMessage');
        
        toastMessage.textContent = message;
        toast.className = `toast ${type === 'error' ? 'error' : ''}`;
        toast.classList.remove('hidden');
        
        // 3秒后自动隐藏
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new VideoDownloader();
});

// 防止页面刷新时丢失密码验证状态
window.addEventListener('beforeunload', () => {
    // 可以选择在页面关闭时清除密码验证状态
    // sessionStorage.removeItem('passwordVerified');
});